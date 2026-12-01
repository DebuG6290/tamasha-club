import { SCENES, SCENE_IDS, assess, defaultShot, EDGES } from '../shared/poora-scenes.mjs';
import { sceneSvg } from '../shared/poora-art.mjs';

export const LENGTH={shoot:30_000,read:12_000,reveal:5_000,intermission:8_000};
export const problem=(status,message)=>Object.assign(new Error(message),{status});
const pick=n=>crypto.getRandomValues(new Uint32Array(1))[0]/0x100000000*n|0;
function shuffle(items){
  const out=[...items];
  for(let i=out.length-1;i>0;i--){const j=pick(i+1);[out[i],out[j]]=[out[j],out[i]]}
  return out;
}
function player(name,key,index){
  const clean=typeof name==='string'?name.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,22):'';
  return {key,name:clean||'Photographer '+(index+1),score:0};
}
export function createNewsroom(code,key,name){
  return {code,owner:key,version:0,phase:'lobby',match:0,edition:0,deadline:null,seats:[player(name,key,0)],deck:[],used:[],receipts:[]};
}
export function seatOf(r,key){return r.seats.findIndex(s=>s.key===key)}
export function joinNewsroom(r,key,name){
  const old=seatOf(r,key);
  if(old!==-1)return {seat:old,changed:false};
  if(r.phase!=='lobby')throw problem(409,'This edition has started. Open the spectator screen to follow along.');
  if(r.seats.length>=6)throw problem(409,'All six desks are taken. The spectator screen is open.');
  r.seats.push(player(name,key,r.seats.length));
  return {seat:r.seats.length-1,changed:true};
}
function stage(r,phase,at){
  r.phase=phase;r.deadline=LENGTH[phase]?at+LENGTH[phase]:null;
}
export function stamp(r){
  const part=r.phase==='read'?r.round.ballot:r.phase==='reveal'?r.round.revealIndex:0;
  return [r.match,r.edition,r.phase,part].join('.');
}
function edition(r,number,at){
  r.edition=number;
  const n=r.seats.length, desks=r.seats.map((_,i)=>i),circle=shuffle(desks);
  const assignment=desks.map(i=>{
    const j=circle.indexOf(i);
    return [circle[(j+1)%n],circle[(j+2)%n]];
  });
  r.round={
    scenes:r.deck.slice((number-1)*n,number*n), menus:desks.map(()=>shuffle([0,1,2])),assignment,
    photos:desks.map(()=>null),votes:desks.map(()=>[null,null]),revealOrder:shuffle(desks),
    ballot:0,revealIndex:0,scoreBefore:r.seats.map(p=>p.score)
  };
  stage(r,'shoot',at);
}
function start(r,at){
  if(r.seats.length<3)throw problem(409,'Three photographers are needed to open the edition.');
  const missing=shuffle(SCENE_IDS.filter(s=>!r.used.includes(s)));
  const rest=shuffle(SCENE_IDS.filter(s=>r.used.includes(s)));
  r.deck=[...missing,...rest].slice(0,r.seats.length*2);
  r.used=[...r.deck];r.match++;
  r.seats.forEach(p=>{p.score=0});
  edition(r,1,at);
}
export function points(correct,edgeCorrect,automatic=false){
  return {reader:correct?(edgeCorrect?3:2):0,photographer:correct&&!automatic?(edgeCorrect?1:2):0};
}
// A ballot carries the reader's seat index and the two separate point awards.
function revealCard(r,author){
  const b=r.round,s=SCENES[b.scenes[author]],photo=b.photos[author];
  const ballots=[];
  for(let reader=0;reader<r.seats.length;reader++){
    const slot=b.assignment[reader].indexOf(author);
    if(slot<0)continue;
    const vote=b.votes[reader][slot];
    const award=points(vote!=null&&b.menus[author][vote.headline]===0,vote!=null&&vote.edge===photo.edge,photo.automatic);
    ballots.push({seat:reader,pick:vote?.edge??null,choice:vote?s.headlines[b.menus[author][vote.headline]]:null,readerPoints:award.reader,photoPoints:award.photographer});
  }
  return {scene:s.id,frame:photo.frame,crop:photo.crop,edge:photo.edge,automatic:photo.automatic,
    headline:s.headlines[0],truth:s.truth,author,ballots};
}
function advance(r,at){
  const b=r.round;
  if(r.phase==='shoot'){
    b.photos=b.photos.map((shot,i)=>{
      if(shot)return shot;
      const scene=SCENES[b.scenes[i]], preset=defaultShot(scene);
      return {...preset,edge:assess(scene,preset.frame,preset.crop).edge,automatic:true};
    });
    b.ballot=0;stage(r,'read',at);return;
  }
  if(r.phase==='read'){
    if(b.ballot===0){b.ballot=1;stage(r,'read',at);return}
    b.revealIndex=0;stage(r,'reveal',at);return;
  }
  if(r.phase==='reveal'){
    const author=b.revealOrder[b.revealIndex];
    for(const vote of revealCard(r,author).ballots){
      r.seats[vote.seat].score+=vote.readerPoints;
      r.seats[author].score+=vote.photoPoints;
    }
    if(++b.revealIndex<b.revealOrder.length){stage(r,'reveal',at);return}
    stage(r,r.edition===2?'finished':'intermission',at);return;
  }
  if(r.phase==='intermission')edition(r,2,at);
}
export function tickNewsroom(r,now){
  let changed=false;
  while(r.deadline!==null&&now>=r.deadline){advance(r,r.deadline);changed=true}
  return changed;
}
export function command(r,seat,input,now){
  if(typeof input.id!=='string'||!/^[a-f0-9-]{16,96}$/.test(input.id))throw problem(400,'This action needs a receipt.');
  if(r.receipts.some(v=>v.seat===seat&&v.id===input.id))return false;
  if(input.turn!==stamp(r))throw problem(409,'That page has turned. The current page is loading.');
  const b=r.round;
  if(input.type==='start'&&(r.phase==='lobby'||r.phase==='finished')){
    if(seat!==0)throw problem(403,'The room host opens each match.');
    start(r,now);
  }else if(input.type==='photo'&&r.phase==='shoot'){
    if(b.photos[seat])throw problem(409,'Your photo is already in print.');
    const scene=SCENES[b.scenes[seat]],check=assess(scene,input.frame,input.crop);
    if(check.error)throw problem(400,check.error);
    b.photos[seat]={frame:input.frame,crop:{x:input.crop.x,y:input.crop.y,w:input.crop.w},edge:check.edge,automatic:false};
    if(b.photos.every(Boolean))advance(r,now);
  }else if(input.type==='vote'&&r.phase==='read'){
    if(b.votes[seat][b.ballot])throw problem(409,'Your ballot is already sealed.');
    if(!Number.isInteger(input.headline)||input.headline<0||input.headline>2||!EDGES.includes(input.edge))throw problem(400,'Choose a headline and an edge.');
    b.votes[seat][b.ballot]={headline:input.headline,edge:input.edge};
    if(b.votes.every(v=>v[b.ballot]))advance(r,now);
  }else if(input.type==='next'&&['reveal','intermission'].includes(r.phase)){
    if(seat!==0)throw problem(403,'The host can turn the page early.');
    advance(r,now);
  }else throw problem(409,'That action belongs to a different page.');
  r.receipts.push({seat,id:input.id});
  if(r.receipts.length>160)r.receipts.shift();
  return true;
}
export function newsroomView(r,seat,now){
  const b=r.round,playing=seat>=0;
  const v={code:r.code,version:r.version,phase:r.phase,edition:r.edition,match:r.match,seat,
    turn:stamp(r),deadline:r.deadline,serverNow:now,players:r.seats.map(s=>({name:s.name,score:s.score}))};
  if(!b)return v;
  if(r.phase==='shoot'){
    v.ready=b.photos.filter(Boolean).length;
    if(playing){const scene=SCENES[b.scenes[seat]];v.locked=Boolean(b.photos[seat]);if(!v.locked)v.brief={scene:scene.id,headline:scene.headlines[0]}}
  }
  if(r.phase==='read'){
    const slot=b.ballot;v.ballot=slot+1;v.ready=b.votes.filter(votes=>votes[slot]).length;
    if(playing){
      v.locked=Boolean(b.votes[seat][slot]);
      if(!v.locked){
        const author=b.assignment[seat][slot],scene=SCENES[b.scenes[author]],photo=b.photos[author];
        // The sealed image has neither the off-frame giveaway layer nor author/scene metadata.
        v.print={picture:sceneSvg(scene,photo.frame,photo.crop,true),options:b.menus[author].map(i=>scene.headlines[i])};
      }
    }
  }
  if(r.phase==='reveal'){v.position=b.revealIndex+1;v.reveal=revealCard(r,b.revealOrder[b.revealIndex])}
  if(r.phase==='finished'||r.phase==='intermission')v.gains=r.seats.map((p,i)=>p.score-b.scoreBefore[i]);
  return v;
}

