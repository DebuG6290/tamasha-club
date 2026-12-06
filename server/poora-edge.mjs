import { digest, json, inputFor } from './room-http.mjs';
import { command, createNewsroom, joinNewsroom, newsroomView, problem, seatOf, tickNewsroom } from './poora-game.mjs';
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const endpoint=/^\/api\/poora\/rooms\/([A-HJ-NP-Z2-9]{6})\/(join|state|action|watch)$/;
const lifetime=24*60*60_000;
const closed=()=>problem(404,'That newsroom has closed. Check the six-character code or open a new room.');
function credential(request){
  const key=request.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{48,96})$/)?.[1];
  if(!key)throw problem(403,'Take a seat to use this newsroom.');
  return key;
}
async function create(store,key,token,name,now){
  const hash=await digest('poora:invite:'+token);
  for(let attempt=0;attempt<4;attempt++){
    const bytes=hash.slice(attempt*12,attempt*12+12).match(/../g);
    const code=bytes.map(c=>alphabet[parseInt(c,16)%alphabet.length]).join('');
    const entry=await store.getWithMetadata(code,{type:'json',consistency:'strong'});
    if(entry?.data?.expires>now){
      if(entry.data.room.owner===key)return newsroomView(entry.data.room,0,now);
      continue;
    }
    const room=createNewsroom(code,key,name);
    const result=await store.setJSON(code,{room,expires:now+lifetime},entry?{onlyIfMatch:entry.etag}:{onlyIfNew:true});
    if(result.modified)return newsroomView(room,0,now);
    const winner=await store.getWithMetadata(code,{type:'json',consistency:'strong'});
    if(winner?.data?.room.owner===key)return newsroomView(winner.data.room,0,now);
  }
  throw problem(503,'The news desk is busy. Open a room again.');
}
async function update(store,code,route,key,input,clock){
  for(let attempt=0;attempt<12;attempt++){
    const item=await store.getWithMetadata(code,{type:'json',consistency:'strong'}),now=clock();
    if(!item||!item.data||item.data.expires<=now)throw closed();
    const room=item.data.room;
    let seat=route==='watch'?-1:seatOf(room,key);
    if(seat<0&&route!=='join'&&route!=='watch')throw problem(403,'This browser has no seat here. Join from the invitation.');
    let changed=tickNewsroom(room,now);
    if(route==='join'){const joined=joinNewsroom(room,key,input.name);seat=joined.seat;changed=changed||joined.changed}
    if(route==='action'){const moved=command(room,seat,input,now);changed=changed||moved}
    if(!changed)return newsroomView(room,seat,now);
    room.version++;
    const save=await store.setJSON(code,{room,expires:now+lifetime},{onlyIfMatch:item.etag});
    if(save.modified)return newsroomView(room,seat,now);
  }
  throw problem(409,'The room changed at the same moment. Please try again.');
}
export async function handlePoora(request,storeFactory,clock=Date.now){
  try{
    const url=new URL(request.url);
    const origin=request.headers.get('origin');
    if(origin&&origin!==url.origin)throw problem(403,'Use the newsroom on this site.');
    if(url.pathname==='/api/poora/rooms'&&request.method==='POST'){
      const token=credential(request),key=await digest(token),input=await inputFor(request);
      return json(201,await create(storeFactory(),key,token,input.name,clock()));
    }
    const match=endpoint.exec(url.pathname);
    if(!match)throw closed();
    const [,code,route]=match,read=route==='state'||route==='watch';
    if(request.method!==(read?'GET':'POST'))throw problem(405,'Method not allowed.');
    const key=route==='watch'?null:await digest(credential(request));
    const result=await update(storeFactory(),code,route,key,read?{}:await inputFor(request),clock);
    return json(200,result);
  }catch(error){
    return json(error.status||503,{error:error.status?error.message:'The newsroom is temporarily unavailable. Please try again.'});
  }
}

