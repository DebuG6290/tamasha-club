import React,{useState,useEffect} from 'react';
import {ArrowUp,ArrowRight,ArrowDown,ArrowLeft,Shield,HandFist,Check,Gear,Pause,Plus,Users,Lightning,Package} from '@phosphor-icons/react';
import {Character,Timer,CardFace,GAME_INFO,TEAM_COLORS,TEAMS,safeCells} from './shared';
import {Results} from './Host';
import {PartyControls} from './PartyGames';
import {SpotControls} from './SpotGame';
import {CategoryControls} from './CategoryDash';
import {SocialArcadePhone} from './SocialArcade';
import {touchFeedback,setPreference} from './audio';

const dirIcons={up:ArrowUp,right:ArrowRight,down:ArrowDown,left:ArrowLeft,stay:Shield};

function Locked({me,reveal}){
  return <div className="locked-screen">
    <Character id={me.character} pose={reveal?2:3}/>
    <h1>{reveal?'Here we go.':'Locked in.'}</h1>
    <p>Look up at the big screen.</p>
    <Check size={36} weight="bold"/>
  </div>;
}

function Terrace({state,me,act}){
  const g=state.game,p=g.players.find(p=>p.id===me.id);
  const [direction,setDirection]=useState('stay');
  const [action,setAction]=useState('move');
  useEffect(()=>{setDirection('stay');setAction('move')},[g.round]);
  if(state.locked.includes(me.id)||state.phase==='reveal')return <Locked me={me} reveal={state.phase==='reveal'}/>;
  const legal=d=>{
    if(action!=='move')return true;
    const v={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0],stay:[0,0]}[d];
    return safeCells(g.round).some(t=>t.x===p.x+v[0]&&t.y===p.y+v[1]);
  };
  return <div className="terrace-controls">
    <div className="controller-heading">
      <Character id={me.character}/>
      <div>
        <p>BEAT {g.round} / 12</p>
        <h1>Your move.</h1>
        <small>You're on {String.fromCharCode(65+p.x)}{p.y+1}{p.protected?' - protected':''}</small>
      </div>
      <Timer state={state}/>
    </div>
    <div className="action-switch" role="group" aria-label="Choose action">
      {[['move',ArrowRight,'Move'],['shove',HandFist,'Shove'],['brace',Shield,'Brace']].map(([a,Icon,label])=>
        <button key={a} disabled={a==='shove'&&p.protected} aria-pressed={action===a} className={action===a?'selected':''} onClick={()=>{setAction(a);if(a==='shove'&&direction==='stay')setDirection('up');touchFeedback()}}><Icon weight="fill"/>{label}</button>
      )}
    </div>
    <p className="control-hint">{action==='brace'?'Hold your tile. Block any shove.':action==='shove'?'Aim at an adjacent tile. You stay put.':'Pick a neighbouring tile, or stay.'}</p>
    <div className="dpad" aria-label="Direction controls">
      {['up','left','stay','right','down'].map(d=>{
        const Icon=dirIcons[d];
        return <button key={d} className={`dir-${d} ${direction===d?'chosen':''}`} aria-label={d==='stay'?'Stay here':d} aria-pressed={direction===d} disabled={action==='brace'||!legal(d)||(action==='shove'&&d==='stay')} onClick={()=>{setDirection(d);touchFeedback()}}>{d==='stay'?<span>STAY</span>:<Icon weight="bold"/>}</button>;
      })}
    </div>
    <button className="button primary lock-button" onClick={()=>act({action,direction:action==='brace'?'stay':direction,round:g.round,version:state.version})}>Lock {action==='brace'?'brace':`${action} ${direction==='stay'?'- stay':direction}`} <Check weight="bold"/></button>
    <p className="controller-foot">Same orientation as the projector.</p>
  </div>;
}

function Rang({state,me,act}){
  const g=state.game,priv=state.private;
  const [selected,setSelected]=useState(null);
  const [wild,setWild]=useState('coral');
  const myTurn=g.order[g.turn]===me.id;
  useEffect(()=>setSelected(null),[g.turnSerial,g.turn]);
  const legal=c=>(c.color==='wild'||c.color===g.color||c.value===g.top.value)&&(!priv.drawn||priv.drawn===c.id);
  const card=priv.hand.find(c=>c.id===selected);
  return <div className="rang-controller">
    <div className="controller-heading">
      <Character id={me.character}/>
      <div>
        <p>YOUR HAND - {priv.hand.length} CARDS</p>
        <h1>{myTurn?'Your turn.':'Hold those cards.'}</h1>
      </div>
      {myTurn&&<Timer state={state}/>}
    </div>
    <div className="phone-discard">
      <CardFace card={g.top} disabled/>
      <p>Match <b>{g.color}</b> or <b>{g.top.value==='reverse'?'reverse':g.top.value}</b>.</p>
    </div>
    <div className="phone-hand">
      {priv.hand.map(c=><CardFace key={c.id} card={c} selected={selected===c.id} disabled={!myTurn||!legal(c)} onClick={()=>{setSelected(c.id);touchFeedback()}}/>)}
    </div>
    {card?.color==='wild'&&<div className="wild-colours" aria-label="Choose next colour">
      {['coral','blue','gold','mint'].map(c=><button className={`${c} ${wild===c?'selected':''}`} aria-label={c} key={c} onClick={()=>{setWild(c);touchFeedback()}}>{c}</button>)}
    </div>}
    {myTurn?(
      card?<button className="button primary lock-button" onClick={()=>act({type:'play',card:card.id,color:wild})}>Play this card <Check/></button>
      :priv.drawn?<button className="button primary lock-button" onClick={()=>act({type:'keep'})}>Keep the new card <Check/></button>
      :<button className="button primary lock-button" disabled={priv.hand.some(legal)} onClick={()=>act({type:'draw'})}>Draw one <Plus/></button>
    ):<p className="waiting-note">{state.players.find(p=>p.id===g.order[g.turn])?.name} is choosing.</p>}
  </div>;
}

function Auto({state,me,act}){
  const g=state.game,priv=state.private;
  const [choice,setChoice]=useState(null);
  useEffect(()=>setChoice(null),[g.round]);
  const t=g.teams.find(t=>t.team===me.team);
  const partner=state.players.find(p=>t.ids.includes(p.id)&&p.id!==me.id);
  if(state.locked.includes(me.id)||state.phase==='reveal')return <Locked me={me} reveal={state.phase==='reveal'}/>;
  return <div className="auto-controller">
    <div className="controller-heading">
      <Character id={me.character}/>
      <div>
        <p>JUNCTION {g.round} / 10</p>
        <h1>{priv.role==='route'?'You pick the road.':'You set the pace.'}</h1>
      </div>
      <Timer state={state}/>
    </div>
    <div className="partner-note"><Users weight="fill"/> {partner?.name} {priv.role==='route'?'controls the pace.':'chooses the route.'}</div>
    <div className="private-clue">
      <b>YOUR CLUE</b>
      <p>{priv.role==='route'?'Tell your partner what the roads look like.':priv.hint}</p>
    </div>
    {priv.role==='route'?
      <div className="route-options">
        {priv.routes.map((r,i)=><button key={r.name} className={choice===i?'selected':''} onClick={()=>{setChoice(i);touchFeedback()}}><span>0{i+1}</span><b>{r.name}</b><small>{r.tag}</small><ArrowRight/></button>)}
      </div>
    :<>
      <div className="auto-resources">
        <span><Lightning weight="fill"/> {t.fuel} fuel</span>
        <span><Package weight="fill"/> {t.cargo} parcels</span>
      </div>
      <div className="pace-options">
        {[['Slow','+2 fuel'],['Cruise','-1 fuel'],['Turbo','-2 fuel']].map(([name,detail],i)=>
          <button disabled={i>t.fuel} className={choice===i?'selected':''} key={name} onClick={()=>{setChoice(i);touchFeedback()}}><b>{name}</b><small>{detail}</small></button>
        )}
      </div>
    </>}
    <button disabled={choice===null} className="button primary lock-button" onClick={()=>act(priv.role==='route'?{route:choice,round:g.round,version:state.version}:{pace:choice,round:g.round,version:state.version})}>Lock {priv.role==='route'?'route':'pace'} <Check/></button>
    <p className="controller-foot">Talk freely. Lock separately.</p>
  </div>;
}

export function Controller({state,act,live}){
  const me=state.players.find(p=>p.id===state.me);
  const [settings,setSettings]=useState(false);
  const [haptic,setHaptic]=useState(true);
  const [clicks,setClicks]=useState(false);

  const gameView = state.phase==='lobby'?'lobby':
    state.phase==='results'?'results':
    state.game.kind==='spot'?'spot':
    state.game.kind==='category'?'category':
    ['bazaar','pressure'].includes(state.game.kind)?'social':
    ['bluff','same'].includes(state.game.kind)?'party':
    state.game.kind;

  const team = TEAMS[me.team];
  const partnerNames = state.players.filter(function(q){return q.team===me.team&&q.id!==me.id}).map(function(q){return q.name}).join('');
  const lobbyInfo = state.paired?'Pair '+team+' - '+(partnerNames||'Waiting for your partner'):'Your own score. Everyone is in.';

  return <main className={`controller paper ${state.game?.kind||''}-phone`} style={{'--team':TEAM_COLORS[me.team]}}>
    <header className="phone-top">
      <b>{me.name} <span>- {state.code}</span></b>
      <button aria-label="Controller settings" onClick={()=>setSettings(!settings)}><Gear/></button>
    </header>
    {settings&&<section className="phone-settings">
      <label><input type="checkbox" checked={haptic} onChange={e=>{setHaptic(e.target.checked);setPreference('haptics',e.target.checked)}}/> Haptics</label>
      <label><input type="checkbox" checked={clicks} onChange={e=>{setClicks(e.target.checked);setPreference('touch',e.target.checked)}}/> Touch sounds</label>
      <small>{navigator.vibrate?'Vibration depends on your device settings.':'This browser does not offer vibration. Visual feedback stays on.'}</small>
    </section>}
    {gameView==='lobby'&&<div className="phone-lobby">
      <Character id={me.character} pose={3}/>
      <h1>You're in.</h1>
      <p>{lobbyInfo}</p>
      <h2>{GAME_INFO[state.selected].name}</h2>
      <p>{GAME_INFO[state.selected].rule}</p>
      <span className="waiting-note">Your host will start the game.</span>
    </div>}
    {gameView==='results'&&<Results state={state} act={act}/>}
    {gameView==='spot'&&<SpotControls state={state} me={me} act={act} live={live}/>}
    {gameView==='category'&&<CategoryControls state={state} me={me} act={act}/>}
    {gameView==='social'&&<SocialArcadePhone room={state} act={act}/>}
    {gameView==='party'&&<PartyControls state={state} me={me} act={act}/>}
    {gameView==='terrace'&&<Terrace state={state} me={me} act={act}/>}
    {gameView==='rang'&&<Rang state={state} me={me} act={act}/>}
    {gameView==='auto'&&<Auto state={state} me={me} act={act}/>}
    {state.paused&&<div className="pause-shade">
      <Pause size={40}/>
      <h1>Quick break.</h1>
      <p>Your choices are safe.</p>
    </div>}
  </main>;
}
