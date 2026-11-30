import React from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import './moon-link.css';

export function MoonClubLink({ newTab = false }) {
  return <a className="club-moon-link" href="/moon" target={newTab ? '_blank' : undefined} rel={newTab ? 'noopener' : undefined}>
    <img src="/assets/moon/moon.webp" width="53" height="43" alt=""/>
    <span><strong>Fine, Keep the Moon</strong><small>Two-player bluffing · Solo practice available</small></span>
    <ArrowUpRight size={22} aria-hidden="true"/>
  </a>;
}
