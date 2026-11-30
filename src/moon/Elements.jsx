import React, { useEffect, useRef, useState } from 'react';
import { ArrowCounterClockwise, BookOpen, Clock, Cloud, FlowerTulip, MusicNotes, StarFour, X } from '@phosphor-icons/react';
import { FAMILIES, OBJECTS } from '../../shared/moon.mjs';

const icons = { Sky: Cloud, Sound: MusicNotes, Garden: FlowerTulip, Time: Clock };
export function Family({ family }) {
  const Icon = icons[family];
  return <span className={'mc-family mc-' + family.toLowerCase()}><Icon size={16} weight="bold"/>{family}</span>;
}
export function Art({ id, className = '' }) {
  return <img className={'mc-art ' + className} src={'/assets/moon/' + id + '.webp'} alt="" width="320" height="260" draggable="false"/>;
}
export function Stamp({ value }) {
  return <span className="mc-stamp" aria-label={value + ' stamp points'}><StarFour weight="fill" size={13}/>{value}</span>;
}
export function Dialog({ title, onClose, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    const focusBefore = document.activeElement;
    if (!d.open) d.showModal();
    return () => { if (d.open) d.close(); focusBefore?.focus?.(); };
  }, []);
  return <dialog className={'mc-dialog' + (wide ? ' mc-wide' : '')} aria-label={title} ref={ref}
    onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current) { const r = ref.current.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose(); } }}>
    <header><h2>{title}</h2><button className="mc-icon" aria-label="Close dialog" onClick={onClose}><X size={21}/></button></header>{children}
  </dialog>;
}
export function FieldGuide({ onClose }) {
  const [branch, setBranch] = useState(null);
  return <Dialog title="Clerk’s handbook" onClose={onClose}>
    <p>Split eight lost objects. One clerk quotes a price from zero to five buttons. The other decides who buys. Take turns naming the price.</p>
    <section className="mc-example"><span className="mc-label">Try an offer</span><div className="mc-example-head"><Art id="moon"/><h3>Mira offers the Pocket Moon for four.</h3></div>
      {branch === null ? <div className="mc-two"><button className="mc-button" onClick={() => setBranch(true)}>I buy it</button><button className="mc-button mc-light" onClick={() => setBranch(false)}>Mira buys it</button></div>
        : <div className="mc-example-result" aria-live="polite"><p>{branch ? 'The Moon goes to you. Four buttons go from your tab to Mira’s.' : 'The Moon goes to Mira. Four buttons go from Mira’s tab to yours.'}</p><button className="mc-link" onClick={() => setBranch(null)}><ArrowCounterClockwise/>Try the other choice</button></div>}</section>
    <h3>At closing</h3><dl className="mc-rule-list"><div><dt>Stamps</dt><dd>Add the printed values in your cabinet.</dd></div><div><dt>Family pair</dt><dd>Both objects in a family earn 4 extra points.</dd></div><div><dt>Private order</dt><dd>Own one object in each requested family for 5 extra points.</dd></div><div><dt>Button tab</dt><dd>Add what you received, subtract what you paid. You can owe buttons.</dd></div></dl>
    <p className="mc-muted">Highest total wins. Equal totals are a draw. The same object can count toward a pair and your order.</p>
  </Dialog>;
}

export function Gallery({ compact = false }) {
  const [family, setFamily] = useState('All');
  const [detail, setDetail] = useState(null);
  const ids = Object.keys(OBJECTS).filter(id => family === 'All' || OBJECTS[id].family === family);
  const obj = OBJECTS[detail];
  return <section className={'mc-gallery' + (compact ? ' is-compact' : '')} aria-label="Object catalogue">
    <div className="mc-gallery-head"><div><span className="mc-label"><BookOpen size={15}/> Object catalogue</span><h2>Left on the last train</h2></div>
    <div className="mc-filters" aria-label="Filter objects by family">{['All', ...FAMILIES].map(f => <button key={f} aria-pressed={family === f} onClick={() => setFamily(f)}>{f}</button>)}</div></div>
    <div className="mc-card-grid">{ids.map(id => <button key={id} className={'mc-object mc-tone-' + OBJECTS[id].family.toLowerCase()} onClick={() => setDetail(id)} aria-label={'Inspect ' + OBJECTS[id].name}><div className="mc-object-top"><Family family={OBJECTS[id].family}/><Stamp value={OBJECTS[id].stamp}/></div><Art id={id}/><strong>{OBJECTS[id].name}</strong><span className="mc-object-note">{OBJECTS[id].note}</span></button>)}</div>
    {obj && <Dialog title={obj.name} onClose={() => setDetail(null)}><div className={'mc-object-detail mc-tone-' + obj.family.toLowerCase()}><Family family={obj.family}/><Art id={detail}/><Stamp value={obj.stamp}/></div><p className="mc-flavour">{obj.note}</p><p>Collect it with <b>{Object.values(OBJECTS).find(o => o !== obj && o.family === obj.family).name}</b> to complete the {obj.family} pair for four extra points.</p></Dialog>}
  </section>;
}
