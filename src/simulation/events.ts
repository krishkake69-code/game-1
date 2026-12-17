import {layoutAt} from './terminals'
import {demandPercent} from './reputation'
import type {Airport} from './airport'
import {manifest,quote,dispatchCrew,type Tail} from './fleet'
export const opportunities={
  charter:{name:'Shuttle charter',detail:'Assigned Greenfield service · +$12 per boarded passenger'},
  demand:{name:'Festival arrivals',detail:'Assigned aircraft with spare seats above route demand · up to 25% more passengers'},
  market:{name:'Harbor food fair',detail:'An operating café or lounge · 25% more café and lounge sales'}
} as const
export type EventKind=keyof typeof opportunities
export interface Offer{kind:EventKind;window:number;start?:number}
const duration=1800
export const eventWindow=(s:Airport)=>Math.floor(s.elapsed/duration)
export function validOffer(s:Airport){
  const o=s.offer
  return !!o&&Object.hasOwn(opportunities,o.kind)&&Number.isSafeInteger(o.window)&&o.window>=0&&o.window<=eventWindow(s)&&
    (o.start===undefined||Number.isSafeInteger(o.start)&&o.start<=s.elapsed&&Math.floor(o.start/duration)===o.window)
}
// Older bookings expire at their original fixed boundary.
export function eventRemaining(s:Airport){
  const o=s.offer
  return o?Math.max(0,(o.start??o.window*duration)+duration-s.elapsed):0
}
export function matchesEvent(s:Airport,a:Tail,kind:EventKind){
  if(a.model==='titan'||!a.gate||a.grounded||a.shop||s.suspended.includes(a.route))return false
  if(kind==='demand'){
    const base={...a,demandPct:demandPercent(s.reputation.score),event:undefined}
    return manifest({...base,event:'demand'})>manifest(base)
  }
  if(kind==='charter')return a.route==='greenfield'
  return layoutAt(s,a.gate).rooms.some(r=>r?.kind==='cafe'||r?.kind==='lounge')
}
// Compare the same next rotation with and without the offer. No manifest mutation.
export function eventPreview(s:Airport,kind:EventKind){
  let best: {gate:string;net:number;extra:number}|undefined
  for(const a of s.fleet){
    if(!a.gate||!matchesEvent(s,a,kind))continue
    const tail={...a,crew:dispatchCrew(s,a.gate),demandPct:demandPercent(s.reputation.score),event:undefined}
    const base=quote(s,tail),boosted=quote(s,{...tail,event:kind})
    const net=boosted.net-base.net
    if(!best||net>best.net)best={gate:a.gate,net,extra:boosted.pax-base.pax}
  }
  return best
}
export function acceptEvent(s:Airport,kind:EventKind){
  if(!Object.hasOwn(opportunities,kind)||eventRemaining(s)>0||!s.fleet.some(a=>matchesEvent(s,a,kind)))return false
  s.offer={kind,window:eventWindow(s),start:s.elapsed};return true
}
export function dispatchEvent(s:Airport,a:Tail){
  delete a.event
  const offer=s.offer
  if(offer&&eventRemaining(s)>0&&matchesEvent(s,a,offer.kind))a.event=offer.kind
}
