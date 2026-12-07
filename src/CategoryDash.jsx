import React,{useState,useRef} from 'react';
import {ArrowRight,Check} from '@phosphor-icons/react';
import {Character,Timer,TEAM_COLORS} from './shared';
import {touchFeedback} from './audio';

export function CategoryHost({state,act}){
  const g=state.game,o=g.outcome,next=()=>act({type:'party-next',round:g.round,epoch:g.epoch});
  const cat=g.categories[g.round-1];
  return <section className={`category-scene ${g.step}`}>
    <p className="eyebrow">ROUND {g.round} / {g.total}</p>
    {g.step==='answer'&&<>
      <h1>{cat.label}</h1>
      <p className="scene-copy">One answer. Quick. Unique answers score double.</p>
      <p className="category-hint"><small>{cat.hint}</small></p>
      <div className="category-locks">{state.players.map(p=><span key={p.id} className={state.locked.includes(p.id)?'locked':''}><Character id={p.character}/><b>{p.name}</b>{state.locked.includes(p.id)&&<Check weight="bold"/>}</span>)}</div>
      <div className="scene-footer"><Timer state={state}/><span>{state.locked.length} / {state.players.length} answered</span></div>
    </>}
    {g.step==='reveal'&&<>
      <h1>{o.totalEntries}/{state.players.length} answered</h1>
      <p className="scene-copy"><b>{cat.label}</b> -- unique = 10 pts, match = 5 pts</p>
      <div className="category-reveal">{o.rows.map(r=>{const p=state.players.find(p=>p.id===r.id);return <div key={r.id} className={`category-row ${r.unique?'unique':''}`}><span className="category-player"><Character id={p?.character}/>{p?.name}</span><span className="category-text">{r.text}</span><span className={`category-points ${r.points>0?'scored':''}`}>{r.points>0?`+${r.points}`:'--'}</span></div>})}</div>
      <div className="scene-footer">
        <button className="button primary" onClick={next}>{g.round===g.total?'See results':'Next round'} <ArrowRight/></button>
      </div>
    </>}
  </section>;
}

export function CategoryControls({state,me,act}){
  const g=state.game,cat=g.categories[g.round-1],[text,setText]=useState('');
  const inputRef=useRef(null);
  const locked=state.locked.includes(me.id);
  const canSubmit=text.trim().length>0&&!locked;
  const send=a=>act({...a,round:g.round,step:g.step,epoch:g.epoch});

  if(state.phase==='lobby')return <div className="phone-lobby"><Character id={me.character} pose={3}/><h1>You're in.</h1><p>Category Dash -- type fast, think unique.</p><span className="waiting-note">Your host will start the game.</span></div>;
  if(state.phase==='results')return null;

  if(locked||g.step==='reveal'){
    return <div className="locked-screen"><Character id={me.character} pose={g.step==='reveal'?2:3}/><h1>{g.step==='reveal'?'Here we go.':'Locked in.'}</h1><p>Look up at the big screen.</p><Check size={36} weight="bold"/></div>;
  }

  return <main className="category-phone paper">
    <header className="phone-top"><b>{me.name} <span>- {state.code}</span></b></header>
    <div className="category-controls">
      <p className="eyebrow">ROUND {g.round} / {g.total}</p>
      <h1>{cat.label}</h1>
      <p className="category-hint"><small>{cat.hint}</small></p>
      <div className="category-input-row">
        <input ref={inputRef} autoFocus autoCapitalize="none" autoCorrect="off" spellCheck="false"
          placeholder="Your answer..."
          value={text} maxLength={40}
          onChange={e=>setText(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter'&&canSubmit){e.preventDefault();send({type:'answer',text});touchFeedback('lock');setText('');}}}/>
        <button className="button primary lock-button" disabled={!canSubmit} onClick={()=>{act({type:'answer',text});touchFeedback('lock');setText('');}}>Lock <Check weight="bold"/></button>
      </div>
      <Timer state={state}/>
    </div>
  </main>;
}
