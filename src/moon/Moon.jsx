import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, ClipboardText, Clock, EnvelopeSimple, MoonStars, SpeakerHigh, SpeakerSlash, Ticket, Users } from '@phosphor-icons/react';
import { newShift, playMove, practiceMove, viewShift } from '../../shared/moon.mjs';
import { Art, Dialog, FieldGuide, Gallery } from './Elements';
import { Table } from './Table';
import { copyInvite, openCounter, randomKey, readStore, unlockSound, useCounter, writeStore } from './session';
import './moon.css';

const PRACTICE = 'tamasha:moon:practice:v1';

function Practice({ go, sound }) {
  const [game, setGame] = useState(() => {
    try {
      const saved = JSON.parse(readStore(PRACTICE));
      if (saved && ['offer','choose','closed'].includes(saved.phase) && Array.isArray(saved.deck) && saved.orders?.length === 2 && Array.isArray(saved.receipts)) return saved;
    } catch { /* A fresh deal also repairs an interrupted save. */ }
    return newShift();
  });
  useEffect(() => { writeStore(PRACTICE, JSON.stringify(game)); }, [game]);
  const botTurn = game.phase === 'offer' ? game.pricer === 1 : game.phase === 'choose' && game.pricer === 0;
  useEffect(() => {
    if (!botTurn) return;
    const timer = setTimeout(() => {
      setGame(current => {
        if (current !== game) return current;
        const next = structuredClone(current);
        playMove(next, 1, practiceMove(viewShift(current, 1)));
        return next;
      });
    }, 680);
    return () => clearTimeout(timer);
  }, [botTurn, game]);
  const act = move => setGame(old => {
    if (move.type === 'rematch') return newShift({ opener: 1 - old.opener });
    const next = structuredClone(old);
    try { playMove(next, 0, move); return next; } catch { return old; }
  });
  return <Table game={viewShift(game, 0)} names={['You','Mira']} practice act={act} onLeave={() => go('/moon')} sound={sound}/>;
}
function TicketPanel({ title, children, item = 'moon' }) {
  return <section className="mc-ticket-panel"><div className="mc-ticket-art"><Art id={item}/></div><span className="mc-label"><Ticket size={16}/> Last train lost property</span><h1>{title}</h1>{children}</section>;
}
function Room({ code, go, sound }) {
  const live = useCounter(code);
  const [name, setName] = useState(''), [copied, setCopied] = useState(false), [manual, setManual] = useState(false);
  const invite = useRef(null);
  const home = () => go('/moon');
  const share = async () => {
    if (await copyInvite()) setCopied(true);
    else { setManual(true); invite.current?.focus(); invite.current?.select(); }
  };
  const leave = async () => { if (await live.act({ type: 'leave' })) home(); };
  const error = live.error && <p className="mc-error" role="alert">{live.error}</p>;
  if (live.unavailable) return <TicketPanel title="This counter is unavailable.">{error}<button className="mc-button" onClick={home}>Back to the game<ArrowRight/></button></TicketPanel>;
  if (!live.key) return <TicketPanel title="A seat is waiting."><p>A friend invited you to split the last train’s lost property. Take the second clerk’s seat.</p>
    <form onSubmit={e => { e.preventDefault(); live.join(name); }}><label className="mc-input">Name on your ticket <small>(optional)</small><input autoComplete="nickname" maxLength={22} placeholder="Noor" value={name} onChange={e => setName(e.target.value)}/></label>
      <button className="mc-button mc-full" disabled={live.busy}>Join this counter<ArrowRight/></button></form>{error}<button className="mc-link" onClick={home}><ArrowLeft/>Game entrance</button></TicketPanel>;
  if (!live.state) return <TicketPanel title="Finding your counter…">{error || <p role="status">Checking your seat and the latest offer.</p>}<button className="mc-link" onClick={home}><ArrowLeft/>Game entrance</button></TicketPanel>;
  if (live.state.status === 'abandoned') return <TicketPanel title="The counter is closed."><p>A clerk left the shift. This counter has closed without a score.</p><button className="mc-button" onClick={home}>Back to the game<ArrowRight/></button></TicketPanel>;
  if (live.state.status === 'waiting') return <TicketPanel title="Send a friend their ticket."><p>You have the first seat. Your shift starts when your friend opens the invitation and joins.</p>
    <label className="mc-input">Private invitation<input ref={invite} readOnly value={location.origin + '/moon/' + code} onFocus={e => e.target.select()}/></label>
    <button className="mc-button mc-full" onClick={share}>{copied ? <Check/> : <ClipboardText/>}{copied ? 'Invitation copied' : 'Copy invitation'}</button>
    {manual && <p className="mc-muted" role="status">The invitation is selected. Copy it and send it to your friend.</p>}<p className="mc-wait-note" role="status"><span className="mc-live-dot"/>Waiting for the second clerk…</p>{error}<button className="mc-link" disabled={live.busy} onClick={leave}>Close invitation</button></TicketPanel>;
  return <>{error}{!live.online && <p className="mc-wait-note" role="status">Reconnecting to your counter…</p>}<Table game={live.state.game} names={live.state.names} rematch={live.state.rematch} act={live.act} busy={live.busy || !live.online} onLeave={live.state.status === 'closed' ? home : leave} sound={sound}/></>;
}
function FrontDesk({ go, openGuide }) {
  const [roomForm, setRoomForm] = useState(false), [name, setName] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const pendingKey = useRef(null), inFlight = useRef(false);
  const create = async e => {
    e.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setError('');
    pendingKey.current ||= randomKey();
    try { const state = await openCounter(name, pendingKey.current); go('/moon/' + state.code); }
    catch (err) { setError(err.message); }
    finally { inFlight.current = false; setBusy(false); }
  };
  let resume = false;
  try { const saved = JSON.parse(readStore(PRACTICE)); resume = !!saved && saved.phase !== 'closed'; } catch { /* No practice saved. */ }
  return <>
    <section className="mc-hero"><div className="mc-hero-art" role="img" aria-label="A brass crescent moon under glass at the lamplit railway lost-property counter"/>
      <div className="mc-hero-copy"><span className="mc-hero-kicker"><i/>Last train lost property</span>
        <h1>Fine, Keep<br/><em>the Moon.</em></h1><p>Name a price for a lost object. Your friend decides which of you has to pay it.</p>
        <div className="mc-actions"><button className="mc-button mc-gold" onClick={() => setRoomForm(true)}>Play a friend<ArrowRight weight="bold"/></button><button className="mc-button mc-glass" onClick={() => go('/moon/practice')}>{resume ? 'Resume practice' : 'Practice solo'}</button></div>
        <div className="mc-hero-meta"><span><Users/>2 players</span><span><Clock/>3–5 min</span><span><Ticket/>8 objects</span></div>
      </div></section>
    <Gallery/><footer className="mc-footer"><span><MoonStars size={19}/> Fine, Keep the Moon</span><button className="mc-link" onClick={openGuide}>Clerk’s handbook<ArrowRight/></button></footer>
    {roomForm && <Dialog title="Open a private counter" onClose={() => { if (!busy) setRoomForm(false); }}><p>You take one seat. Share the invitation with a friend to fill the other.</p>
      <form onSubmit={create}><label className="mc-input">Name on your ticket <small>(optional)</small><input autoComplete="nickname" maxLength={22} placeholder="Mira" value={name} onChange={e => setName(e.target.value)}/></label>
        <button className="mc-button mc-full" disabled={busy}><EnvelopeSimple/>{busy ? 'Opening the counter…' : 'Create invitation'}</button></form>{error && <p className="mc-error" role="alert">{error}</p>}</Dialog>}
  </>;
}

export function Moon() {
  const [path, setPath] = useState(() => location.pathname.replace(/\/$/, ''));
  const [guide, setGuide] = useState(false), [sound, setSound] = useState(() => readStore('tamasha:moon:sound') === 'on');
  const go = next => { history.pushState({}, '', next); setGuide(false); setPath(next); window.scrollTo(0, 0); };
  useEffect(() => {
    document.title = 'Fine, Keep the Moon · Tamasha Club';
    const back = () => { setPath(location.pathname.replace(/\/$/, '')); setGuide(false); };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);
  const toggle = () => { if (!sound) unlockSound(); writeStore('tamasha:moon:sound', sound ? 'off' : 'on'); setSound(!sound); };
  const home = path === '/moon', practice = path === '/moon/practice';
  return <div className="moon-app" onPointerDown={() => { if (sound) unlockSound(); }}>
    <a className="mc-skip" href="#moon-main">Skip to game</a><header className="mc-nav"><div className="mc-nav-inner">
      <a className="mc-brand" href="/"><span className="mc-brand-mark"><MoonStars size={24} weight="duotone"/></span>Tamasha Club</a>
      <div className="mc-nav-tools"><button className="mc-nav-help" onClick={() => setGuide(true)}><BookOpen size={19}/><span>How to play</span></button><button className="mc-icon" aria-label={sound ? 'Mute sound' : 'Enable sound'} aria-pressed={sound} onClick={toggle}>{sound ? <SpeakerHigh size={21}/> : <SpeakerSlash size={21}/>}</button></div>
    </div></header><main id="moon-main" className="mc-container">{home ? <FrontDesk go={go} openGuide={() => setGuide(true)}/> : practice ? <Practice go={go} sound={sound}/> : <Room key={path} code={path.split('/').pop()} go={go} sound={sound}/>}</main>
    {guide && <FieldGuide onClose={() => setGuide(false)}/>}
  </div>;
}
