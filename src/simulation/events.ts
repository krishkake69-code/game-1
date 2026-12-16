import {layoutAt} from './terminals'
import {stands} from '../config/airfield'
import type {Airport} from './airport'
import {routes,models,type Tail} from './fleet'
export const opportunities={
  charter:{name:'Shuttle charter',detail:'Assigned Greenfield service · +$12 per boarded passenger'},
  demand:{name:'Festival arrivals',detail:'Assigned aircraft with spare seats above route demand · up to 25% more passengers'},
  market:{name:'Harbor food fair',detail:'An operating café or lounge · 25% more café and lounge sales'}
} as const
export type EventKind=keyof typeof opportunities
export interface Offer{kind:EventKind;window:number}
export const eventWindow=(s:Airport)=>Math.floor(s.elapsed/1800)
export function matchesEvent(s:Airport,a:Tail,kind:EventKind){
  if(a.model==='titan'||!a.gate||a.grounded||a.shop||s.suspended.includes(a.route))return false
  if(kind==='demand')return models[a.model].seats>routes[a.route].demand
  if(kind==='charter')return a.route==='greenfield'
  return layoutAt(s,a.gate).rooms.some(r=>r?.kind==='cafe'||r?.kind==='lounge')
}
export function acceptEvent(s:Airport,kind:EventKind){
  if(!Object.hasOwn(opportunities,kind)||s.offer?.window===eventWindow(s)||!s.fleet.some(a=>matchesEvent(s,a,kind)))return false
  s.offer={kind,window:eventWindow(s)};return true
}
export function dispatchEvent(s:Airport,a:Tail){
  delete a.event
  const offer=s.offer
  if(offer?.window===eventWindow(s)&&matchesEvent(s,a,offer.kind))a.event=offer.kind
}
