import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {SCENE_IDS,SCENES,TUTORIAL,EDGES,assess,defaultShot,fitCamera,heightOf} from '../shared/poora-scenes.mjs';
import {sceneSvg,sourceArt} from '../shared/poora-art.mjs';
import {command,createNewsroom,joinNewsroom,newsroomView,stamp,tickNewsroom,points,LENGTH} from '../server/poora-game.mjs';
import {handlePoora} from '../server/poora-edge.mjs';

const uid=()=>randomBytes(16).toString('hex');
function make(n){
  const r=createNewsroom('ABC234','key0','Meera');
  for(let i=1;i<n;i++)joinNewsroom(r,'key'+i,'Desk '+i);
  return r;
}
function send(r,seat,type,data={},now=1000){return command(r,seat,{id:uid(),turn:stamp(r),type,...data},now)}
test('all 24 illustrated assignments have a legal unambiguous photo at every frame',()=>{
  assert.equal(SCENE_IDS.length,24);
  assert.equal(new Set(SCENE_IDS.map(id=>SCENES[id].reveal)).size,24);
  const edgeCounts=Object.fromEntries(EDGES.map(e=>[e,0]));
  for(const id of SCENE_IDS){
    const s=SCENES[id];edgeCounts[s.side]++;
    assert.equal(new Set(s.headlines).size,3);
    const {crop}=defaultShot(s);
    for(let frame=0;frame<60;frame++)assert.deepEqual(assess(s,frame,crop),{edge:s.side},id+' at '+frame);
    assert.notEqual(sourceArt(s,15),sourceArt(s,44));
    assert.notEqual(sourceArt(s,13),sourceArt(s,13,{hideGiveaway:true}));
    assert.match(sceneSvg(s,15,crop,true),/^<svg xmlns=/);
    for(const bad of [{...crop,w:800},{...crop,x:-1},{...crop,y:447},null,{...crop,w:NaN}])assert.ok(assess(s,24,bad).error);
  }
  assert.deepEqual(Object.values(edgeCounts),[6,6,6,6]);
  assert.equal(assess(TUTORIAL,24,defaultShot(TUTORIAL).crop).edge,'bottom');
  for(const width of [183,272,401,605,799]){const c=fitCamera(900,900,width);assert(c.x+c.w<=800&&c.y+heightOf(c)<=450)}
});
for(const count of [3,4,5,6])test(count+' people publish two editions with balanced assignments, private ballots, exact scores and a fresh rematch',()=>{
  const r=make(count),expected=new Array(count).fill(0);
  assert.throws(()=>send(r,1,'start'),/host/);
  send(r,0,'start');
  assert.equal(r.deck.length,2*count);
  assert.equal(new Set(r.deck).size,count*2);
  const original=[...r.deck];
  for(let edition=1;edition<=2;edition++){
    assert.equal(r.phase,'shoot');assert.equal(r.edition,edition);
    const readers=r.seats.map((_,i)=>i);
    for(const seat of readers){
      const v=newsroomView(r,seat,1000);
      assert.equal(v.brief.scene,r.round.scenes[seat]);
      assert.equal(v.brief.headline,SCENES[v.brief.scene].headlines[0]);
      assert(!v.deck&&!v.round&&!v.assignment&&!v.players.some(p=>'key'in p));
      const shot=defaultShot(SCENES[v.brief.scene]);
      const a={id:uid(),type:'photo',turn:v.turn,...shot};
      assert.equal(command(r,seat,a,1000),true);assert.equal(command(r,seat,a,1000),false);
    }
    assert.equal(r.phase,'read');
    for(let slot=0;slot<2;slot++){
      for(const seat of readers){
        const view=newsroomView(r,seat,1000),author=r.round.assignment[seat][slot];
        assert.notEqual(author,seat);
        assert.notEqual(r.round.assignment[seat][0],r.round.assignment[seat][1]);
        assert.deepEqual(Object.keys(view.print).sort(),['options','picture']);
        const s=SCENES[r.round.scenes[author]],p=r.round.photos[author];
        assert.equal(view.print.picture,sceneSvg(s,p.frame,p.crop,true));
        const headline=seat===0&&slot===1?s.headlines[1]:s.headlines[0];
        const edge=seat%2===0?s.side:EDGES[(EDGES.indexOf(s.side)+1)%4];
        const right=headline===s.headlines[0],caught=edge===s.side;
        expected[seat]+=right?(caught?3:2):0;expected[author]+=right?(caught?1:2):0;
        send(r,seat,'vote',{headline:view.print.options.indexOf(headline),edge});
      }
    }
    assert.equal(r.phase,'reveal');
    for(let n=0;n<count;n++){
      const v=newsroomView(r,-1,1000);
      assert.equal(v.position,n+1);assert.equal(v.reveal.ballots.length,2);
      assert.equal(v.reveal.edge,SCENES[v.reveal.scene].side);
      send(r,0,'next');
    }
    assert.deepEqual(r.seats.map(s=>s.score),expected);
    if(edition===1){assert.equal(r.phase,'intermission');send(r,0,'next')}
  }
  assert.equal(r.phase,'finished');send(r,0,'start');
  assert.equal(r.match,2);assert(!r.deck.some(s=>original.includes(s)));assert(r.seats.every(s=>s.score===0));
});
test('timers cover missing photographers, readers, abandoned screens and reconnects without extra scoring',()=>{
  const r=make(3);send(r,0,'start');
  const expiry=r.deadline;assert.equal(tickNewsroom(r,expiry-1),false);assert.equal(tickNewsroom(r,expiry),true);
  assert(r.round.photos.every(p=>p.automatic&&p.edge));
  const author=r.round.assignment[0][0],s=SCENES[r.round.scenes[author]],view=newsroomView(r,0,expiry);
  send(r,0,'vote',{headline:view.print.options.indexOf(s.headlines[0]),edge:s.side},expiry);
  assert(newsroomView(r,0,expiry).locked);
  assert.equal(tickNewsroom(r,expiry+250000),true);assert.equal(r.phase,'finished');
  assert.deepEqual(r.seats.map(s=>s.score),[3,0,0]);assert.equal(tickNewsroom(r,expiry+350000),false);
  assert.deepEqual(points(true,false,true),{reader:2,photographer:0});assert.equal(LENGTH.read,12000);
});
class MemoryStore{
  entries=new Map();
  async getWithMetadata(k){return structuredClone(this.entries.get(k))??null}
  async setJSON(k,data,{onlyIfNew,onlyIfMatch}){
    const current=this.entries.get(k);
    if((onlyIfNew&&current)||(onlyIfMatch&&current?.etag!==onlyIfMatch))return {modified:false};
    this.entries.set(k,{etag:uid(),data:structuredClone(data)});return {modified:true};
  }
}
test('room HTTP survives simultaneous seats and actions, rejects stale stamps and serves a public spectator',async()=>{
  const storage=new MemoryStore(),keys=Array.from({length:8},()=>uid()+uid());let clock=1000;
  async function api(route,seat,body,extra={}){
    const headers={...(seat===null?{}:{authorization:'Bearer '+keys[seat]}),...extra};
    const response=await handlePoora(new Request('https://club.example/api/poora/rooms'+route,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)}),()=>storage,()=>clock);
    return [response.status,await response.json()];
  }
  const [first,duplicate]=await Promise.all([api('',0,{name:'Mira'}),api('',0,{name:'Mira'})]);assert.equal(first[0],201);assert.equal(first[1].code,duplicate[1].code);
  const room='/'+first[1].code;
  assert.equal((await api(room+'/state',7))[0],403);
  assert.equal((await api(room+'/watch',null))[1].seat,-1);
  assert.equal((await api(room+'/watch',null,undefined,{origin:'https://bad.example'}))[0],403);
  const joins=await Promise.all([1,2,3,4,5].map(i=>api(room+'/join',i,{name:'Player '+i})));
  assert(joins.every(([status])=>status===200));
  assert.equal((await api(room+'/join',6,{name:'Late'}))[0],409);
  const lobby=(await api(room+'/state',0))[1];assert.equal(lobby.players.length,6);
  const cmd=(seat,v,type,fields={},id=uid())=>api(room+'/action',seat,{id,turn:v.turn,type,...fields});
  const started=await cmd(0,lobby,'start');assert.equal(started[0],200);
  assert.equal((await cmd(1,lobby,'start'))[0],409);
  const watch=(await api(room+'/watch',null))[1];assert(!watch.brief&&!watch.print);
  const states=await Promise.all([0,1,2,3,4,5].map(i=>api(room+'/state',i)));
  const id=uid();
  const locked=await Promise.all(states.map(([,v],i)=>cmd(i,v,'photo',defaultShot(SCENES[v.brief.scene]),i===0?id:uid())));
  assert(locked.every(([status])=>status===200));
  assert.equal((await cmd(0,states[0][1],'photo',defaultShot(SCENES[states[0][1].brief.scene]),id))[0],200);
  const voter=(await api(room+'/state',3))[1];assert.equal(voter.phase,'read');assert(voter.print);
  assert(!(await api(room+'/watch',null))[1].print);
  clock+=26*60*60*1000;assert.equal((await api(room+'/watch',null))[0],404);
});

