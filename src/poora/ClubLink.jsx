import React from 'react';
import {ArrowUpRight,Camera} from '@phosphor-icons/react';
import './link.css';
export function PooraClubLink({newTab=false}){
  return <a className="club-press-link" href="/poora-scene" target={newTab?'_blank':undefined} rel={newTab?'noopener':undefined}>
    <i><Camera size={31} weight="duotone" aria-hidden="true"/></i>
    <span><strong>Poora Scene!</strong><small>A photographic bluff for 3 to 6 friends</small></span><ArrowUpRight size={22} aria-hidden="true"/>
  </a>;
}

