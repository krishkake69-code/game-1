import {capacity} from './concourse'
import {gateIds,stands,type Gate} from '../config/airfield'
import type {Airport} from './airport'
import type {Route,Tail} from './fleet'
import type {Hall} from './terminals'

import {overseas} from '../config/overseas'
export {overseas}
export function international(r:Route):r is keyof typeof overseas{return Object.hasOwn(overseas,r)}
export function borderReady(s:Airport){
  const c=s.infrastructure.terminalC
  return !!c&&capacity(c,'immigration')>0
}
export function heavyCrown(s:Airport){
  return gateIds.some(g=>stands[g].terminal==='C'&&s.infrastructure.grades?.[g]===3)
}
export function borderGate(s:Airport,g:Gate,r:Route){
  if(!international(r))return true
  const c=s.infrastructure.terminalC
  return !!c&&stands[g].terminal==='C'&&borderReady(s)&&Math.max(c.level,s.infrastructure.grades?.[g]??0)>=overseas[r].gate
}
// Count tenths of passengers. Each service processes only the cleared upstream group.
export interface Clearance {checked:number;screened:number;admitted:number}
export function clearGroup(a:Tail,h:Hall,work:number,pax:number){
  const q=a.clearance??={checked:0,screened:0,admitted:0}
  const target=pax*10
  if(q.admitted===target)return true
  q.checked=Math.min(target,q.checked+work*4)
  q.screened=Math.min(q.checked,q.screened+6+capacity(h,'security'))
  q.admitted=Math.min(q.screened,q.admitted+capacity(h,'immigration'))
  return q.admitted===target
}
