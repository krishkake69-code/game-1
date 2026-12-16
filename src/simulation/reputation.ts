import type {Airport} from './airport'
import type {Tail} from './fleet'
import {stands} from '../config/airfield'
import {satisfaction} from './satisfaction'

export const thresholds=[25,45,70,90]
export const factorKeys=['satisfaction','reliability','service','efficiency'] as const
type Factors=Record<typeof factorKeys[number],number>
export interface Observation extends Factors{
  condition?:number;gate:keyof typeof stands;hold:number;serviceTypes:number;pax:number;processing:number
}
export interface Reputation{
  score:number;last:number;delta:number;peak:number;history:Observation[]
}
const bounded=(n:number)=>Math.min(100,Math.max(0,Math.round(n)))
export function startingReputation(flights:number):Reputation{
  const score=20+Math.min(25,Math.floor(Math.sqrt(flights)*2))
  return {score,last:flights,delta:0,peak:score,history:[]}
}
export const eligibleReputation=(s:Airport,required:number)=>s.reputation.score>=required
export const demandPercent=(score:number)=>100+Math.round((bounded(score)-20)*.15)
export const weighted=(f:Factors)=>.40*f.satisfaction+.25*f.reliability+.20*f.service+.15*f.efficiency
export function observeDeparture(s:Airport,a:Tail,pax:number){
  const r=s.reputation
  if(!a.gate||r.last>=s.flights)return
  // Pre-upgrade flights lack a full observation from dispatch.
  if(a.demandPct===undefined){r.last=s.flights;r.delta=0;return}
  const harbor=stands[a.gate].terminal==='B',layout=harbor?s.infrastructure.terminalB!:s
  const serviceTypes=new Set(layout.rooms.flatMap(room=>room?[room.kind]:[])).size
  const hold=a.holdTicks??0,processing=a.processingTicks??0
  const sample:Observation={gate:a.gate,condition:a.condition,hold,processing,pax,serviceTypes,
    satisfaction:satisfaction(s,a.gate).score,
    reliability:bounded(65/(1+hold/300)+.35*a.condition),
    service:Math.min(100,40+15*serviceTypes),
    efficiency:processing?bounded(30+35*(pax*10/processing)):50}
  r.history.push(sample);if(r.history.length>12)r.history.shift()
  const target=Math.round(r.history.reduce((total,f)=>total+weighted(f),0)/r.history.length)
  const diff=target-r.score
  r.delta=Math.sign(diff)*Math.min(2,Math.ceil(Math.abs(diff)/10))
  r.score+=r.delta;r.peak=Math.max(r.peak,r.score);r.last=s.flights
}
export function validReputation(r:Reputation,flights:number){
  const score=(v:number)=>Number.isInteger(v)&&v>=0&&v<=100
  const count=(v:number)=>Number.isSafeInteger(v)&&v>=0
  return !!r&&score(r.score)&&score(r.peak)&&r.peak>=r.score&&count(r.last)&&r.last<=flights&&
    Number.isInteger(r.delta)&&Math.abs(r.delta)<=2&&Array.isArray(r.history)&&r.history.length<=12&&
    r.history.every(f=>f&&Object.hasOwn(stands,f.gate)&&(f.condition===undefined||score(f.condition))&&factorKeys.every(k=>score(f[k]))&&count(f.hold)&&count(f.processing)&&
      count(f.pax)&&f.pax>=1&&f.pax<=320&&count(f.serviceTypes)&&f.serviceTypes<=8)
}
