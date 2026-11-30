import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Coins, EnvelopeSimple, Key, ListBullets, Receipt, SealCheck, StarFour } from '@phosphor-icons/react';
import { closingMoment, OBJECTS, ORDERS } from '../../shared/moon.mjs';
import { Art, Dialog, Family, Gallery, Stamp } from './Elements';
import { receiptSound } from './session';

const signed = n => n > 0 ? '+' + n : String(n);
const buttons = n => n + (n === 1 ? ' button' : ' buttons');
function PrivateOrder({ game }) {
  const order = ORDERS[game.order];
  const families = new Set(game.cabinets[game.seat].map(id => OBJECTS[id].family));
  return <section className="mc-order"><span className="mc-label"><EnvelopeSimple size={15}/> Your private order</span>
    <h3>{order.name}</h3><div className="mc-order-families">{order.families.map(f => <span key={f} className={families.has(f) ? 'filled' : ''}><Family family={f}/>{families.has(f) && <Check size={14} weight="bold" aria-label="Collected"/>}</span>)}</div>
    <p>{order.families.every(f => families.has(f)) ? 'Order filled. Five points at closing.' : 'Collect both families for 5 points at closing.'}</p>
  </section>;
}

function Cabinets({ game, names }) {
  return <section className="mc-cabinets"><h3>Clerks’ cabinets</h3>{[game.seat, 1 - game.seat].map(i =>
    <div className="mc-cabinet" key={i}><div className="mc-cab-title"><strong>{i === game.seat ? 'You' : names[i]}</strong><span>Public <b>{game.scores[i].total}</b> · Tab <b>{signed(game.tabs[i])}</b></span></div>
      {game.cabinets[i].length ? <ul>{game.cabinets[i].map(id => <li key={id}><Art id={id}/><span>{OBJECTS[id].name}</span></li>)}</ul> : <p>No objects yet.</p>}
    </div>)}</section>;
}
function Receipts({ game, names, all = false }) {
  const entries = all ? [...game.receipts].reverse() : game.receipts.slice(-1);
  return <div className="mc-receipts">{entries.length ? entries.map(r => <div key={r.turn} className="mc-receipt"><Receipt size={19}/><div><span>Sale {r.turn} · {OBJECTS[r.item].name}</span><strong>{r.buyer === game.seat ? 'You paid ' + names[1 - r.buyer] : names[r.buyer] + ' paid you'} {buttons(r.price)}.</strong></div></div>) : <p className="mc-muted">The first receipt appears when an object changes hands.</p>}</div>;
}
function StationItem({ id, selected, onSelect, disabled }) {
  const obj = OBJECTS[id];
  const content = <><div className="mc-object-top"><Family family={obj.family}/><Stamp value={obj.stamp}/></div><Art id={id}/><strong>{obj.name}</strong><span className="mc-object-note">{obj.note}</span>{selected && <span className="mc-chosen"><Check size={12} weight="bold"/> Selected</span>}</>;
  const classes = 'mc-lot mc-tone-' + obj.family.toLowerCase() + (selected ? ' selected' : '');
  return disabled ? <div className={classes}>{content}</div> : <button type="button" className={classes} aria-pressed={selected} onClick={onSelect}>{content}</button>;
}

function Closing({ game, names, rematch, onRematch, onLeave, busy }) {
  const [log, setLog] = useState(false);
  const us = game.seat, other = 1 - us;
  const delta = game.scores[us].total - game.scores[other].total;
  const { receipt, order } = closingMoment(game);
  const who = i => i === us ? 'You' : names[i];
  return <section className="mc-closing">
    <div className="mc-final-icon"><SealCheck size={38}/></div><span className="mc-label">All eight objects claimed</span>
    <h1>{delta === 0 ? 'An even split.' : delta > 0 ? 'You win the shift.' : names[other] + ' wins the shift.'}</h1>
    <p className="mc-standfirst">The orders are open. Here’s the closing receipt.</p>
    <div className="mc-final-grid">{[us, other].map(i => <article className="mc-final-card" key={i}><div className="mc-final-score"><h2>{who(i)}</h2><strong>{game.scores[i].total}</strong></div>
      <p><EnvelopeSimple size={16}/>{ORDERS[game.orders[i]].name} · {ORDERS[game.orders[i]].families.join(' + ')}</p>
      <dl>{[['Object stamps','stamps'],['Family pairs','pairs'],['Private order','order'],['Button tab','tab']].map(([label,k]) => <div key={k}><dt>{label}</dt><dd>{signed(game.scores[i][k])}</dd></div>)}</dl>
      <p className="mc-final-items">{game.cabinets[i].map(id => OBJECTS[id].name).join(' · ') || 'Empty cabinet'}</p></article>)}</div>
    <div className="mc-moment"><Art id={receipt.item}/><div><span className="mc-label">Sale {receipt.turn} · Closing replay</span><h3>{OBJECTS[receipt.item].name}</h3><p>{who(receipt.buyer)} paid {buttons(receipt.price)}.{order !== null ? ' That filled the ' + ORDERS[order].name + ' order.' : ' This was the final object on the counter.'}</p></div></div>
    <div className="mc-actions"><button className="mc-button" disabled={busy || rematch[us]} onClick={onRematch}>{rematch[us] ? 'Waiting for the other clerk…' : rematch[other] ? 'Accept rematch' : 'Play a rematch'}<ArrowRight/></button><button className="mc-button mc-light" onClick={() => setLog(true)}><Receipt/>All receipts</button><button className="mc-link" onClick={onLeave}>Leave counter</button></div>
    {log && <Dialog title="Sales ledger" onClose={() => setLog(false)}><Receipts all game={game} names={names}/></Dialog>}
  </section>;
}

export function Table({ game, names, practice, act, rematch = [false, false], busy = false, onLeave, sound }) {
  const [selection, setSelection] = useState(null), [price, setPrice] = useState(2), [modal, setModal] = useState('');
  const previous = useRef(game.receipts.length);
  const us = game.seat, other = 1 - us;
  const mine = game.phase === 'offer' ? game.pricer === us : game.pricer !== us;
  const id = game.shelf.includes(selection) ? selection : game.shelf[0];
  useEffect(() => { setSelection(null); setPrice(2); }, [game.receipts.length, game.opener]);
  useEffect(() => {
    if (game.receipts.length > previous.current && sound) receiptSound(game.receipts.at(-1).item);
    previous.current = game.receipts.length;
  }, [game.receipts.length, sound]);
  const leave = () => { setModal(''); onLeave(); };
  if (game.phase === 'closed') return <Closing game={game} names={names} rematch={rematch} busy={busy} onRematch={() => act({ type: 'rematch' })} onLeave={leave}/>;
  const offered = game.offer;
  const help = game.phase === 'offer' ? (mine ? 'Choose an object and the price you would pay yourself.' : names[other] + ' is choosing an object and a price.') : (mine ? 'Choose who takes the object and who receives the buttons.' : names[other] + ' decides which of you buys it.');
  return <div className="mc-table-wrap">
    <div className="mc-table-top"><button className="mc-link" onClick={() => setModal('leave')}><ArrowLeft/>Leave counter</button><span className="mc-label">{practice ? 'Practice shift' : 'Private counter'}</span></div>
    <div className="mc-round"><div><span className="mc-label"><Key size={15}/> Last train lost property</span><h1>The night counter</h1></div><div className="mc-round-number"><span>SALE</span> {String(game.receipts.length + 1).padStart(2, '0')} <small>/ 08</small></div></div>
    <div className="mc-progress" aria-label={'Completed ' + game.receipts.length + ' sales out of 8'}>{Array.from({ length: 8 }, (_, i) => <i key={i} className={i < game.receipts.length ? 'done' : i === game.receipts.length ? 'now' : ''}/>)}</div>
    <div className="mc-play-grid"><section className="mc-counter">
      <div className="mc-turn-caption"><span className="mc-live-dot"/><span>{mine ? 'Your turn' : names[other] + '’s turn'}</span></div>
      <h2>{game.phase === 'offer' ? (mine ? 'Name your price.' : 'An offer is coming.') : (mine ? 'Who buys it?' : 'Your offer is on the counter.')}</h2><p className="mc-instruction">{help}</p>
      <button className="mc-pocket-order" onClick={() => setModal('order')}><EnvelopeSimple size={16}/>Your order · {ORDERS[game.order].families.join(' + ')}</button>
      <div className="mc-shelf">{(offered ? [offered.item] : game.shelf).map(item => <StationItem key={item} id={item} selected={!offered && mine && item === id} onSelect={() => setSelection(item)} disabled={!mine || !!offered}/>)}</div>
      {game.phase === 'offer' && mine && <div className="mc-pricing"><fieldset><legend>Price in buttons</legend><div className="mc-price-row">{[0,1,2,3,4,5].map(p => <button type="button" aria-pressed={p === price} key={p} onClick={() => setPrice(p)}>{p}</button>)}</div></fieldset>
        <button className="mc-button mc-full" disabled={busy} onClick={() => act({ type: 'offer', item: id, price })}>Offer for {buttons(price)}<ArrowRight/></button></div>}
      {offered && <div className="mc-offered"><span><Coins size={21}/>{buttons(offered.price)}</span><small>Binding price</small></div>}
      {offered && mine && <div className="mc-two mc-options"><button className="mc-button" disabled={busy} onClick={() => act({ type: 'choose', buy: true })}><b>I buy it</b><small>Pay {names[other]} {buttons(offered.price)}</small></button><button className="mc-button mc-light" disabled={busy} onClick={() => act({ type: 'choose', buy: false })}><b>{names[other]} buys it</b><small>Receive {buttons(offered.price)}</small></button></div>}
      {!mine && <p className="mc-wait-note" role="status"><span className="mc-live-dot"/>Waiting for {names[other]}…</p>}
    </section><aside className="mc-sidebar"><PrivateOrder game={game}/><Cabinets game={game} names={names}/><div className="mc-side-tools"><button className="mc-link" onClick={() => setModal('ledger')}><ListBullets/>Sales ledger</button><button className="mc-link" onClick={() => setModal('catalogue')}><StarFour/>Catalogue</button></div></aside></div>
    <div aria-live="polite"><Receipts game={game} names={names}/></div>
    {modal === 'catalogue' && <Dialog title="Counter inventory" wide onClose={() => setModal('')}><Gallery compact/></Dialog>}
    {modal === 'ledger' && <Dialog title="Sales ledger" onClose={() => setModal('')}><Receipts all game={game} names={names}/></Dialog>}
    {modal === 'order' && <Dialog title="Your customer" onClose={() => setModal('')}><PrivateOrder game={game}/></Dialog>}
    {modal === 'leave' && <Dialog title="Leave the counter?" onClose={() => setModal('')}><p>{practice ? 'Your practice shift will be here when you return.' : 'Leaving closes this match for both clerks without a score. You can also close the tab and use the invitation to reconnect.'}</p><div className="mc-two"><button className="mc-button" onClick={() => setModal('')}>Keep playing</button><button className="mc-button mc-light" disabled={busy} onClick={leave}>Leave counter</button></div></Dialog>}
  </div>;
}
