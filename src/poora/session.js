import {useCallback,useEffect,useRef,useState} from 'react';
import {readStore,writeStore,randomKey} from '../client-store.js';
const prefix='tamasha:poora:';
export const CODE=/^[A-HJ-NP-Z2-9]{6}$/;
export const gameUrl=code=>'/poora-scene/'+code;
export const watchUrl=code=>'/poora-scene/watch/'+code;
export const storedSeat=code=>readStore(prefix+'seat:'+code)||null;
async function call(route,token,body){
  let r;
  try{
    r=await fetch('/api/poora/rooms'+route,{method:body===undefined?'GET':'POST',
      headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},
      body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(10000)});
  }catch{throw Error('The newsroom is out of reach. Check your connection and try again.')}
  const data=await r.json().catch(()=>({}));
  if(!r.ok||!data.code)throw Object.assign(Error(data.error||'The newsroom could not open. Please try again.'),{status:r.status});
  return data;
}
async function takeSeat(code,name){
  const pending=prefix+(code?'joining:'+code:'creating');
  const token=(code&&storedSeat(code))||readStore(pending)||randomKey();
  writeStore(pending,token);
  const view=await call(code?'/'+code+'/join':'',token,{name});
  writeStore(prefix+'seat:'+view.code,token);writeStore(pending,'');
  return view;
}
export const createRoom=name=>takeSeat(null,name);
export const joinRoom=(code,name)=>takeSeat(code,name);
export async function shareLink(url){
  try{await navigator.clipboard.writeText(url);return true}catch{return false}
}
export function useNewsroom(code,watch){
  const [token,setToken]=useState(()=>storedSeat(code)),[v,setView]=useState(null),[error,setError]=useState(''),[online,setOnline]=useState(true),[busy,setBusy]=useState(false),[closed,setClosed]=useState(false);
  const waiting=useRef(false),last=useRef(null),pending=useRef(null);
  const accept=useCallback(next=>{
    if(!last.current||next.version>last.current.version||(next.version===last.current.version&&next.serverNow>=last.current.serverNow)){
      last.current={...next,received:Date.now()};setView(last.current);
    }
    setOnline(true);
  },[]);
  useEffect(()=>{
    if((!token&&!watch)||closed)return;
    let stopped=false,timer;
    const poll=async()=>{
      try{const next=await call('/'+code+(watch?'/watch':'/state'),watch?null:token);
        if(!stopped)accept(next);
      }catch(e){if(!stopped){
        setOnline(false);
        if(e.status===403&&!watch){writeStore(prefix+'seat:'+code,'');setToken(null);last.current=null;setView(null);setError(e.message);return}
        if(e.status===404){setClosed(true);setError(e.message);return}
      }}finally{if(!stopped)timer=setTimeout(poll,document.hidden?2200:1050)}
    };
    poll();return()=>{stopped=true;clearTimeout(timer)};
  },[code,watch,token,closed,accept]);
  async function join(name){
    if(waiting.current)return;
    waiting.current=true;setBusy(true);setError('');
    try{const next=await joinRoom(code,name);accept(next);setToken(storedSeat(code))}
    catch(e){setError(e.message);if(e.status===404)setClosed(true)}
    finally{waiting.current=false;setBusy(false)}
  }
  async function action(type,fields={}){
    if(waiting.current||!last.current||watch)return false;
    waiting.current=true;setBusy(true);setError('');
    const body={type,turn:last.current.turn,...fields},signature=JSON.stringify(body);
    if(pending.current?.signature!==signature)pending.current={signature,body:{...body,id:randomKey()}};
    try{
      accept(await call('/'+code+'/action',token,pending.current.body));pending.current=null;return true;
    }catch(e){
      if(e.status===409){try{accept(await call('/'+code+'/state',token))}catch{setOnline(false)}}
      setError(e.message);return false;
    }finally{waiting.current=false;setBusy(false)}
  }
  return {v,error,online,busy,closed,token,join,action};
}

