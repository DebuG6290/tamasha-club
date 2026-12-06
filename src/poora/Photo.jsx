import React,{memo,useEffect,useId,useMemo,useRef,useState} from 'react';
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Camera,Check,CornersOut,Pause,Play} from '@phosphor-icons/react';
import {assess,defaultShot,EDGES,evidence,fitCamera,FULL,heightOf,LAST_FRAME,limit,sceneById,TUTORIAL} from '../../shared/poora-scenes.mjs';
import {sourceArt} from '../../shared/poora-art.mjs';
export const arrows=[ArrowUp,ArrowRight,ArrowDown,ArrowLeft];
const localArt='/assets/poora/annual-day.webp';
const Body=memo(function Body({scene,frame}){
  const markup=useMemo(()=>scene.id===TUTORIAL.id?'':sourceArt(scene,frame),[scene,frame]);
  if(scene.id===TUTORIAL.id)return <><rect width="800" height="450" fill="#495466"/><image x="0" y="25" width="800" height="400" href={localArt}/></>;
  return <g dangerouslySetInnerHTML={{__html:markup}}/>;
});
export function Picture({scene,frame=24,box=FULL,label,children}){
  return <svg className="ps-picture" viewBox={[box.x,box.y,box.w,heightOf(box)].join(' ')} role="img" aria-label={label||'Illustrated scene'} preserveAspectRatio="xMidYMid meet">
    <Body scene={scene} frame={frame}/>{children}
  </svg>;
}
function Framing({scene,frame,crop}){
  const {x,y,w}=crop,h=heightOf(crop),marks=[[x,y,1,1],[x+w,y,-1,1],[x+w,y+h,-1,-1],[x,y+h,1,-1]];
  const outline='M0 0h800v450H0z M'+x+' '+y+'v'+h+'h'+w+'v-'+h+'z';
  return <g aria-hidden="true" pointerEvents="none">
    <path d={outline} fill="#1c2039" fillOpacity=".55" fillRule="evenodd"/>
    <rect x={x} y={y} width={w} height={h} fill="none" stroke="#fff1d0" strokeWidth="1.5"/>
    {marks.map(([px,py,dx,dy],i)=><path key={i} d={'M'+(px+dx*19)+' '+py+'H'+px+'v'+dy*19} stroke="#fff5b9" strokeWidth="5" fill="none"/>)}
    {evidence(scene,frame).anchors.map(([px,py],i)=><g key={i} transform={'translate('+px+' '+py+')'} stroke="#fff6c7" fill="none" strokeWidth="1.5"><circle r="12" strokeDasharray="6 4"/><path d="M-4 0h8M0-4v8"/></g>)}
  </g>;
}
export function CameraDesk({scene,onSubmit,busy=false,training=false}){
  const preset=defaultShot(scene),[frame,setFrame]=useState(preset.frame),[crop,setCrop]=useState(()=>fitCamera(92,46,602));
  const [running,setRunning]=useState(false),drag=useRef(null),area=useRef(null);
  const check=assess(scene,frame,crop),id=useId();
  useEffect(()=>{
    if(!running||scene.id===TUTORIAL.id)return;
    const timer=setInterval(()=>setFrame(v=>(v+1)%(LAST_FRAME+1)),100);
    return()=>clearInterval(timer);
  },[running,scene.id]);
  function move(dx,dy){setRunning(false);setCrop(r=>fitCamera(r.x+dx,r.y+dy,r.w))}
  function resize(w){setRunning(false);setCrop(r=>fitCamera(r.x+(r.w-w)/2,r.y+(heightOf(r)-heightOf({w}))/2,w))}
  function point(e){const rect=area.current.getBoundingClientRect();return [(e.clientX-rect.left)/rect.width*800,(e.clientY-rect.top)/rect.height*450]}
  const shot=()=>{if(check.error||busy)return;setRunning(false);onSubmit({frame,crop})};
  return <div className="ps-layout">
    <div><div className="ps-section-line"><span>Viewfinder</span><span>{scene.id===TUTORIAL.id?'Still photograph':'Six-second clip'}</span></div>
      <div className="ps-viewfinder" ref={area} tabIndex={0} role="group" aria-label="Move crop with arrow keys or drag on the image" onKeyDown={e=>{
        const d={ArrowUp:[0,-6],ArrowRight:[6,0],ArrowDown:[0,6],ArrowLeft:[-6,0]}[e.key];if(d){e.preventDefault();move(...d)}
      }} onPointerDown={e=>{
        const [px,py]=point(e);setRunning(false);e.currentTarget.setPointerCapture(e.pointerId);
        const inside=px>=crop.x&&px<=crop.x+crop.w&&py>=crop.y&&py<=crop.y+heightOf(crop);
        const box=inside?crop:fitCamera(px-crop.w/2,py-heightOf(crop)/2,crop.w);
        if(!inside)setCrop(box);drag.current={dx:px-box.x,dy:py-box.y};
      }} onPointerMove={e=>{if(drag.current){const [px,py]=point(e);setCrop(fitCamera(px-drag.current.dx,py-drag.current.dy,crop.w))}}}
      onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}>
        <Picture scene={scene} frame={frame} label="The full scene and your adjustable crop"><Framing scene={scene} frame={frame} crop={crop}/></Picture>
      </div>
      {scene.id!==TUTORIAL.id&&<div className="ps-scrub"><button type="button" aria-label={running?'Pause clip':'Play clip'} onClick={()=>setRunning(v=>!v)}>{running?<Pause weight="fill"/>:<Play weight="fill"/>}</button><label htmlFor={id+'time'}>Time</label><input id={id+'time'} type="range" min="0" max={LAST_FRAME} value={frame} onChange={e=>{setRunning(false);setFrame(+e.target.value)}}/><output>{(frame/10).toFixed(1)} s</output></div>}
      <div className="ps-scrub"><CornersOut size={22}/><label htmlFor={id+'size'}>Frame size</label><input id={id+'size'} type="range" min="272" max="624" value={crop.w} onChange={e=>resize(+e.target.value)}/><output>{Math.round(crop.w/8)}%</output></div>
      <div className="ps-nudge"><span>Nudge frame</span>{arrows.map((Icon,i)=><button key={i} type="button" aria-label={'Move frame '+EDGES[i]} onClick={()=>move(...[[0,-8],[8,0],[0,8],[-8,0]][i])}><Icon size={16}/></button>)}</div>
    </div>
    <aside className="ps-desk"><div className="ps-kicker"><Camera size={15}/> Your private headline</div><h2>{scene.headlines[0]}</h2>
      <p>Drag the frame and keep both focus marks. Leave the detail that gives away the truth just outside one edge.</p>
      <div className={'ps-valid '+(!check.error?'yes':'')} aria-live="polite">{!check.error&&<Check size={17}/>} {check.error||'Ready for print.'}</div>
      <button type="button" className="ps-primary" disabled={Boolean(check.error)||busy} onClick={shot}><Camera size={20} weight="fill"/>{busy?'Printing…':'Lock my photo'}</button>
      {training&&<button className="ps-text" type="button" onClick={()=>{setCrop({...preset.crop});setFrame(preset.frame)}}>Show me a valid frame</button>}
    </aside>
  </div>;
}
export function Ballot({print,onVote,busy=false}){
  const [choice,choose]=useState(null);
  const url=useMemo(()=>print.picture?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(print.picture):null,[print.picture]);
  return <div className="ps-layout"><div><div className="ps-section-line"><span>Anonymous photograph</span><span>Sealed print</span></div>
    <div className="ps-print">{url?<img className="ps-picture" alt="Another photographer’s cropped illustration" src={url}/>:<Picture scene={TUTORIAL} box={print.crop} label="A woman in a sari raises her palm beside a blue engine"/>}</div></div>
    <section className="ps-desk"><div className="ps-kicker">{choice===null?'First pick':'Second pick'}</div>
      {choice===null?<><h2>Which headline are they selling?</h2><div className="ps-options">{print.options.map((t,i)=><button key={t} onClick={()=>choose(i)}><b>{'ABC'[i]}</b>{t}</button>)}</div></>:
      <><h2>Where’s the giveaway?</h2><p className="ps-chosen">{print.options[choice]}</p><div className="ps-edge-grid">{EDGES.map((edge,i)=>{const Icon=arrows[i];return <button disabled={busy} key={edge} onClick={()=>onVote(choice,edge)}><Icon size={21}/>{edge}</button>})}</div><small>Tap an edge to seal both picks.</small>
        <button type="button" className="ps-text" onClick={()=>choose(null)} disabled={busy}>Change headline</button></>}
    </section></div>;
}
export function Reveal({card,players,started,controls,after}){
  const scene=sceneById(card.scene),[percent,setPercent]=useState(0);
  useEffect(()=>{
    let handle,stopped=false;
    const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    function update(){
      if(stopped)return;
      const x=reduce?1:limit((Date.now()-started-300)/1050,0,1);
      setPercent(x*x*(3-2*x));if(x<1)handle=requestAnimationFrame(update);
    }
    update();return()=>{stopped=true;cancelAnimationFrame(handle)};
  },[started,card.scene]);
  const box={};for(const key of ['x','y','w'])box[key]=card.crop[key]+(FULL[key]-card.crop[key])*percent;
  const crop=card.crop,author=players[card.author]?.name||'The photo desk';
  return <><div className="ps-layout"><div><div className="ps-section-line"><span>The pullback</span><span>Same frame</span></div>
    <div className="ps-print"><Picture scene={scene} frame={card.frame} box={box} label={percent>.8?card.truth:'The printed photograph pulls back.'}>{percent>.85&&<rect x={crop.x} y={crop.y} width={crop.w} height={heightOf(crop)} fill="none" stroke="#fff5c8" strokeWidth="3" strokeDasharray="12 6"/>}</Picture></div></div>
    <section className="ps-desk"><div className="ps-kicker">The published headline</div><h2>{card.headline}</h2>
      <div style={{visibility:percent>.74?'visible':'hidden'}}><div className="ps-answer">Open the {card.edge} edge</div><p>{card.truth}</p>
        <small>{card.automatic?'Desk preset':'Framed by '+author}</small></div>
      {percent>.96&&controls}
    </section></div>{percent>.96&&after}</>;
}

