import React,{useEffect,useRef,useState} from 'react';
import QRCode from 'qrcode';
import {ArrowLeft,ArrowRight,ArrowUpRight,Camera,Check,Copy,Eye,Hourglass,Newspaper,UsersThree,X} from '@phosphor-icons/react';
import {SCENES,TUTORIAL,assess,defaultShot} from '../../shared/poora-scenes.mjs';
import {Ballot,CameraDesk,Picture,Reveal} from './Photo';
import {CODE,createRoom,gameUrl,joinRoom,shareLink,useNewsroom,watchUrl} from './session';
import {readStore,writeStore} from '../client-store';
import './press.css';

const BASE='/poora-scene',nameKey='tamasha:poora:byline';
function Brand(){return <a className="ps-brand" href={BASE}><span><Camera weight="fill" size={21}/></span>Poora Scene<i>!</i></a>}
function Rules({close}){
  const ref=useRef(null);
  useEffect(()=>{
    const dialog=ref.current;dialog.showModal();return()=>dialog.close();
  },[]);
  return <dialog className="ps-rules" ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
    <article><button type="button" aria-label="Close rules" className="ps-dismiss" onClick={close}><X size={22}/></button>
      <p className="ps-kicker">The photographer’s handbook</p><h2>How to play</h2>
      <ol><li><strong>Frame the headline.</strong> Each photographer gets a different six-second cartoon and 30 seconds to crop a convincing photo.</li>
      <li><strong>Read two prints.</strong> On each one, pick the secret headline and the edge hiding the giveaway. You get 12 seconds per print.</li>
      <li><strong>Open the frame.</strong> Everyone sees the same pullback. After two editions, the most points wins. Ties share the front page.</li></ol>
      <table><caption>Points per ballot</caption><thead><tr><th>Reader’s pick</th><th>Photographer</th><th>Reader</th></tr></thead><tbody>
        <tr><th>Misses headline</th><td>0</td><td>0</td></tr><tr><th>Gets headline</th><td>2</td><td>2</td></tr><tr><th>Gets both</th><td>1</td><td>3</td></tr></tbody></table>
      <p className="ps-fine">An unfinished photo goes to print with a preset frame. Its photographer earns zero. A missed ballot scores zero for both people.</p>
      <button className="ps-primary" onClick={close}>Got it <Check size={17}/></button>
    </article></dialog>;
}
function Form({mode,code:initial='',onSubmit,busy,error,cancel}){
  const [name,setName]=useState(()=>readStore(nameKey)||''),[code,setCode]=useState(initial);
  const joining=mode==='join';
  return <form className="ps-form" onSubmit={e=>{e.preventDefault();const n=name.trim();if(!n||(joining&&!CODE.test(code)))return;writeStore(nameKey,n);onSubmit(n,code)}}>
    <h2>{joining?'Take a seat.':'Open a newsroom.'}</h2><p>{joining?'Enter the room code from your host.':'You’ll get an invitation to send to your friends.'}</p>
    {joining&&!initial&&<label>Room code<input aria-label="Room code" inputMode="text" autoCapitalize="characters" autoCorrect="off" maxLength="6" required value={code} pattern="[A-HJ-NP-Z2-9]{6}" placeholder="ABC234" onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g,''))}/></label>}
    {joining&&initial&&<div className="ps-code-mini">Newsroom {initial}</div>}
    <label>Your byline<input autoFocus maxLength="22" required name="name" autoComplete="off" placeholder="What should we call you?" value={name} onChange={e=>setName(e.target.value)}/></label>
    {error&&<p className="ps-error" role="alert">{error}</p>}
    <div className="ps-buttons"><button className="ps-primary" disabled={busy||!name.trim()||(joining&&!CODE.test(code))}>{busy?'Opening…':joining?'Join newsroom':'Create invitation'}<ArrowRight size={19}/></button>{cancel&&<button type="button" className="ps-text" onClick={cancel}>Back</button>}</div>
  </form>;
}
function Landing(){
  const [form,setForm]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const lock=useRef(false);
  async function take(n,code){
    if(lock.current)return;lock.current=true;setBusy(true);setError('');
    try{const view=await (form==='join'?joinRoom(code,n):createRoom(n));location.assign(gameUrl(view.code))}
    catch(e){setError(e.message);lock.current=false;setBusy(false)}
  }
  return <main className="ps-home"><section className="ps-hero-copy">
    <div className="ps-kicker"><span className="ps-red-dot"/> The photo desk</div>
    <h1>Poora<br/><em>Scene!</em></h1>
    {form?<Form key={form} mode={form} onSubmit={take} busy={busy} error={error} cancel={()=>{setForm(null);setError('')}}/>:<>
      <p className="ps-lede">Crop a cartoon. Sell a ridiculous headline. See which friend spots what you left out.</p>
      <p className="ps-meta"><UsersThree size={20}/> 3–6 players <span/> 2 editions <span/> About 4 min</p>
      <div className="ps-buttons"><button className="ps-primary" onClick={()=>setForm('create')}>Open a newsroom <ArrowRight weight="bold"/></button><button className="ps-secondary" onClick={()=>setForm('join')}>Join a room</button></div>
    </>}
    </section><div className="ps-paper-wrap"><article className="ps-frontpage">
      <div className="ps-mast-top"><span>THE PHOTO EDITION</span><span>WARM-UP</span></div><div className="ps-newspaper">The Tamasha Times</div>
      <div className="ps-photo-wrap"><Picture scene={TUTORIAL} box={defaultShot(TUTORIAL).crop} label="Dadi holds one hand up to the 8:15 express"/><span className="ps-frame-corners" aria-hidden="true"/></div>
      <h2>Dadi stops the 8:15 express with one hand.</h2><a className="ps-try" href={BASE+'/try'}>Try this photo <ArrowUpRight weight="bold"/></a></article></div></main>;
}
function Training(){
  const preset=defaultShot(TUTORIAL),[stage,setStage]=useState('read'),[shot,setShot]=useState(preset),[vote,setVote]=useState(null),[opened,setOpened]=useState(0);
  const options=[TUTORIAL.headlines[1],TUTORIAL.headlines[0],TUTORIAL.headlines[2]];
  function read(h,e){setVote({h,e});setOpened(Date.now());setStage('reveal')}
  const edge=assess(TUTORIAL,shot.frame,shot.crop).edge||'bottom';
  return <main className="ps-work"><PageTitle eyebrow="Warm-up · one photograph" title={stage==='edit'?'Take the camera.':stage==='handoff'?'Pass it on.':stage==='reveal'?'Poora scene!':'Read the photo.'}/>
    {stage==='read'&&<Ballot print={{options,crop:shot.crop}} onVote={read}/>}
    {stage==='edit'&&<CameraDesk scene={TUTORIAL} training onSubmit={input=>{setShot(input);setStage('handoff')}}/>}
    {stage==='handoff'&&<div className="ps-wait"><Camera size={34}/><h2>Your photo is locked.</h2><p>Give the screen to someone who hasn’t seen the full scene.</p><button className="ps-primary" onClick={()=>setStage('read')}>I’m ready to read <ArrowRight/></button></div>}
    {stage==='reveal'&&<Reveal started={opened} card={{scene:TUTORIAL.id,...shot,edge,headline:TUTORIAL.headlines[0],truth:TUTORIAL.truth,author:0}} players={[{name:'the warm-up desk'}]} controls={<div className="ps-sample-end"><p className="ps-result-note">Your ballot earned {vote.h===1?(vote.e===edge?3:2):0} points.</p>
      <button className="ps-primary" onClick={()=>setStage('edit')}>Frame it for a friend <Camera size={17}/></button><a className="ps-text" href={BASE}>Play with a group <ArrowRight size={16}/></a></div>}/>}
    </main>;
}
function PageTitle({eyebrow,title,children}){return <div className="ps-page-title"><div><p className="ps-kicker">{eyebrow}</p><h1>{title}</h1></div>{children}</div>}
function Now({v}){const [t,setT]=useState(Date.now());useEffect(()=>{const h=setInterval(()=>setT(Date.now()),240);return()=>clearInterval(h)},[]);
  const seconds=Math.max(0,Math.ceil((v.deadline-v.serverNow-Math.max(0,t-v.received))/1000));
  return v.deadline?<div className={'ps-clock '+(seconds<6?'urgent':'')} aria-label={seconds+' seconds remaining'}><Hourglass size={19}/>{seconds}<small>s</small></div>:null}
function Invitation({v,watch}){
  const url=location.origin+gameUrl(v.code),[qr,setQr]=useState(''),[copied,setCopied]=useState('');
  useEffect(()=>{let live=true;QRCode.toDataURL(url,{width:185,margin:1,color:{dark:'#26283b',light:'#fff9e8'}}).then(s=>{if(live)setQr(s)}).catch(()=>{});return()=>{live=false}},[url]);
  const input=useRef(null);
  return <div className="ps-invitation"><div className="ps-kicker">Newsroom invitation</div><div className="ps-ticket"><div><small>ROOM CODE</small><b>{v.code}</b><p>Scan to join on a phone.</p></div>{qr&&<img width="104" height="104" alt="QR code to join the newsroom" src={qr}/>}</div>
    <label className="ps-share-input">Invitation link<input ref={input} readOnly value={url} onFocus={e=>e.target.select()}/></label>
    <div className="ps-buttons"><button className="ps-secondary" onClick={async()=>{if(await shareLink(url))setCopied('Copied');else{input.current.focus();input.current.select();setCopied('Select and copy the invitation')}}}><Copy size={16}/>{copied||'Copy invitation'}</button>
    {!watch&&<a className="ps-text" href={watchUrl(v.code)} target="_blank" rel="noopener">Projector view <ArrowUpRight size={16}/></a>}</div></div>;
}
function Waiting({v,watch}){
  const what=v.phase==='shoot'?'photos printed':'ballots sealed';
  return <div className="ps-wait">{watch?<Eye size={35}/>:<Check size={35}/>}<h2>{watch?(v.phase==='shoot'?'Photographers at work.':'The votes are coming in.'):(v.phase==='shoot'?'Your photo is in print.':'Your ballot is sealed.')}</h2>
    <p>{v.ready} of {v.players.length} {what}. {watch?'The reveal will appear here.':'The room turns the page together.'}</p>
    <div className="ps-progress">{v.players.map((p,i)=><i key={i} className={i<v.ready?'on':''}/>)}</div></div>;
}
function Standings({v,action,busy,watch}){
  const list=v.players.map((p,i)=>({...p,seat:i})).sort((a,b)=>b.score-a.score);
  const winners=list.filter(p=>p.score===list[0].score).map(p=>p.name);
  return <div className="ps-standings"><div><div className="ps-kicker"><Newspaper/> {v.phase==='finished'?'Final edition':'First edition'}</div><h2>{v.phase==='finished'?(winners.length===1?winners[0]+' makes the front page.':'A shared front page.'):'The next edition is coming.'}</h2><p>{v.phase==='finished'?(winners.length>1?winners.join(', ')+' tie for first.':'Two editions are in print.'):'Everyone gets a fresh scene and two new prints to read.'}</p>
    {!watch&&v.seat===0&&<button className="ps-primary" disabled={busy} onClick={()=>action(v.phase==='finished'?'start':'next')}>{v.phase==='finished'?'Play another match':'Open edition two'} <ArrowRight/></button>}
    {v.phase==='finished'&&<a className="ps-text" href={BASE}>Back to the photo desk <ArrowRight size={15}/></a>}
    </div><ol>{list.map(p=><li key={p.seat}><span>{list.findIndex(o=>o.score===p.score)+1}</span><b>{p.name}{p.seat===v.seat?' (you)':''}</b><small>+{v.gains?.[p.seat]||0} this edition</small><strong>{p.score}</strong></li>)}</ol></div>;
}
function Room({code,watch}){
  const state=useNewsroom(code,watch),{v,action,token,busy,error,online,closed}=state;
  const anchor=useRef({turn:null,start:0});
  if(v?.phase==='reveal'&&anchor.current.turn!==v.turn)anchor.current={turn:v.turn,start:v.received-(v.serverNow-(v.deadline-5000))};
  if(closed)return <main className="ps-work"><PageTitle eyebrow="Newsroom" title="This room has closed."/><p>{error}</p><a href={BASE} className="ps-primary">Open the photo desk</a></main>;
  if(!token&&!watch)return <main className="ps-work ps-join"><Form mode="join" code={code} onSubmit={name=>state.join(name)} busy={busy} error={error}/><a className="ps-text" href={watchUrl(code)}>Watch as a spectator <Eye size={17}/></a></main>;
  if(!v)return <main className="ps-work"><PageTitle eyebrow={'Newsroom '+code} title={online?'Opening the newsroom…':'Reconnecting…'}/><p>{error||'Finding your desk.'}</p><a href={BASE} className="ps-text">Back to the photo desk</a></main>;
  const titles={lobby:'The newsroom.',shoot:watch?'At the photo desk.':'Make the front page.',read:watch?'Ballots are open.':'Read the photo.',reveal:'Poora scene!',intermission:'Stop the presses.',finished:'The final edition.'};
  const eyebrow=v.phase==='lobby'?(watch?'Projector view':'Before the presses roll'):'Edition '+v.edition+' of 2 · '+(v.phase==='read'?'Print '+v.ballot+' of 2':v.phase==='reveal'?'Reveal '+v.position+' of '+v.players.length:'Room '+v.code);
  return <main className="ps-work"><PageTitle eyebrow={eyebrow} title={titles[v.phase]}><Now v={v}/></PageTitle>
    {!online&&<p role="status" className="ps-error">Connection interrupted. Reconnecting to your desk…</p>}
    {error&&<p className="ps-error" role="alert">{error}</p>}
    {v.phase==='lobby'&&<div className="ps-layout ps-lobby"><Invitation v={v} watch={watch}/><div className="ps-desk"><div className="ps-kicker"><UsersThree/> Photographers</div><h2>{v.players.length} of 6 seats filled.</h2><ol className="ps-roster">{v.players.map((p,i)=><li key={i}><i>{p.name.charAt(0).toUpperCase()}</i><b>{p.name}</b><small>{[i===0?'Host':'',i===v.seat?'You':''].filter(Boolean).join(' · ')}</small></li>)}</ol>
      {v.seat===0?<><button className="ps-primary" disabled={busy||v.players.length<3} onClick={()=>action('start')}>Start edition <ArrowRight/></button>{v.players.length<3&&<p className="ps-fine">Invite {3-v.players.length} more to start.</p>}</>:<p className="ps-fine">The host can start once three people have joined.</p>}</div></div>}
    {v.phase==='shoot'&&(!watch&&!v.locked&&v.brief?<CameraDesk key={v.turn} scene={SCENES[v.brief.scene]} busy={busy} onSubmit={data=>action('photo',data)}/>:<Waiting v={v} watch={watch}/>)}
    {v.phase==='read'&&(!watch&&!v.locked&&v.print?<Ballot key={v.turn} print={v.print} busy={busy} onVote={(headline,edge)=>action('vote',{headline,edge})}/>:<Waiting v={v} watch={watch}/>)}
    {v.phase==='reveal'&&<Reveal key={v.turn} card={v.reveal} players={v.players} started={anchor.current.start} controls={v.seat===0&&<button className="ps-text" disabled={busy} onClick={()=>action('next')}>Next page <ArrowRight size={16}/></button>} after={<div className="ps-ballot-results">{v.reveal.ballots.map(b=><div key={b.seat}><strong>{v.players[b.seat].name}</strong><span>{b.pick?'Opened '+b.pick:'Missed the ballot'}</span><b>+{b.readerPoints}</b></div>)}<div><strong>{v.players[v.reveal.author].name}</strong><span>Photo credit</span><b>+{v.reveal.ballots.reduce((s,b)=>s+b.photoPoints,0)}</b></div></div>}/>}
    {['finished','intermission'].includes(v.phase)&&<Standings v={v} action={action} busy={busy} watch={watch}/>}
  </main>;
}
export function Poora(){
  const [rules,setRules]=useState(false);const parts=location.pathname.replace(/\/+$/,'').split('/').slice(2);
  const watch=parts[0]?.toLowerCase()==='watch',code=(parts[watch?1:0]||'').toUpperCase(),training=parts[0]?.toLowerCase()==='try';
  useEffect(()=>{document.title='Poora Scene! · Tamasha Club'},[]);
  return <div className="press-app"><div className="ps-shell"><header className="ps-nav"><Brand/><nav><a href="/" className="ps-club-back"><ArrowLeft size={15}/> Tamasha Club</a><button onClick={()=>setRules(true)}>How to play</button></nav></header>
    {training?<Training/>:CODE.test(code)?<Room code={code} watch={watch}/>:parts[0]?<main className="ps-work"><PageTitle eyebrow="Newsroom" title="Check the room code."/><a className="ps-primary" href={BASE}>Go to the photo desk</a></main>:<Landing/>}
    <footer className="ps-footer"><span><Newspaper size={15}/> Tamasha Club</span><a href={BASE}>The photo desk</a></footer></div>{rules&&<Rules close={()=>setRules(false)}/>}</div>;
}

