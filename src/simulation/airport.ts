import {catalog,goals,roomCount,type Layout} from './concourse'
export const phases = ['APPROACH','LANDING','TAXI_TO_GATE','PARKED','DISEMBARKING','SERVICING','BOARDING','PUSHBACK','TAXI_TO_RUNWAY','TAKEOFF','DEPARTED'] as const
export type Phase = typeof phases[number]
export const TICK = 0.1
export const UPGRADE = 3500
export const CAPACITY = 24
export const PAYOUT = 1260
export interface Flight {phase:Phase;ticks:number}
export interface Airport extends Flight,Layout {
  version: 2
  secondary:Flight
  level: 1 | 2
  cash: number
  flights: number
  phase: Phase
  ticks: number
}
export function initial(): Airport {
  return {version:2,rooms:Array(8).fill(null),pier:false,secondGate:false,grants:0,secondary:{phase:'DEPARTED',ticks:0},level:1,cash:10000,flights:0,phase:'APPROACH',ticks:0}
}
const times: Record<Phase,number> = {APPROACH:55,LANDING:60,TAXI_TO_GATE:90,PARKED:14,DISEMBARKING:120,SERVICING:35,BOARDING:120,PUSHBACK:25,TAXI_TO_RUNWAY:80,TAKEOFF:80,DEPARTED:25}
export function processing(phase: Phase) { return phase === 'BOARDING' || phase === 'DISEMBARKING' }
export function settlement(s:Airport){
  return PAYOUT+320*roomCount(s,'cafe')+440*roomCount(s,'lounge')
}
function rate(s:Airport,f:Flight){
  if(!processing(f.phase))return 1
  const other=f===s?s.secondary:s
  if(s.secondGate&&other.phase===f.phase){
    // Keep serving the manifest already in progress. Gate A breaks exact ties.
    if(other.ticks>f.ticks||(other.ticks===f.ticks&&f===s.secondary))return 0
  }
  return s.level+roomCount(s,f.phase==='BOARDING'?'kiosk':'baggage')
}
export function onMovementArea(f:Flight){
  return ['APPROACH','LANDING','TAXI_TO_GATE','PUSHBACK','TAXI_TO_RUNWAY','TAKEOFF'].includes(f.phase)
}
function advance(s:Airport,f:Flight,other?:Flight){
  f.ticks+=rate(s,f)
  if(f.ticks<times[f.phase])return
  // Hold at the stand or off-map until the entire movement area is clear.
  if((f.phase==='BOARDING'||f.phase==='DEPARTED') && other && onMovementArea(other)){
    f.ticks=times[f.phase]-1
    return
  }
  if(f.phase==='TAKEOFF'){s.cash+=settlement(s);s.flights++}
  f.phase=phases[(phases.indexOf(f.phase)+1)%phases.length];f.ticks=0
}
export function tick(s:Airport){
  advance(s,s,s.secondGate?s.secondary:undefined)
  if(s.secondGate)advance(s,s.secondary,s)
}
export function progress(s:Airport,interpolation=0,f:Flight=s){
  return Math.min(1,(f.ticks+interpolation*rate(s,f))/times[f.phase])
}
export function upgrade(s: Airport) {
  if (s.level !== 1 || s.cash < UPGRADE) return false
  s.cash -= UPGRADE
  s.level = 2
  return true
}
export function passengers(s: Airport) {
  function arrived(f:Flight){
    if(f.phase==='DISEMBARKING')return Math.floor(CAPACITY*progress(s,0,f))
    return ['SERVICING','BOARDING','PUSHBACK','TAXI_TO_RUNWAY','TAKEOFF'].includes(f.phase)?CAPACITY:0
  }
  return s.flights*CAPACITY+arrived(s)+(s.secondGate?arrived(s.secondary):0)
}
function validFlight(f:Flight){
  return !!f && phases.includes(f.phase) && Number.isInteger(f.ticks) && f.ticks>=0 && f.ticks<times[f.phase]
}
function validBase(s:Airport){
  return (s.level===1||s.level===2)&&Number.isSafeInteger(s.cash)&&s.cash>=0&&Number.isSafeInteger(s.flights)&&s.flights>=0&&validFlight(s)
}
export function valid(value:unknown):value is Airport {
  if(!value||typeof value!=='object')return false
  const s=value as Airport
  return s.version===2&&validBase(s)&&validFlight(s.secondary)&&typeof s.secondGate==='boolean'&&
    typeof s.pier==='boolean'&&Number.isInteger(s.grants)&&s.grants>=0&&s.grants<=goals.length&&
    Array.isArray(s.rooms)&&s.rooms.length===8&&s.rooms.every((r,i)=>r===null||((s.pier||i<4)&&r&&Object.hasOwn(catalog,r.kind)&&Number.isInteger(r.turn)&&r.turn>=0&&r.turn<4))&&
    !(s.secondGate&&onMovementArea(s)&&onMovementArea(s.secondary))
}
export function restore(value:unknown):Airport{
  if(valid(value))return value
  if(value && typeof value==='object' && 'version' in value && value.version===1){
    const old=value as Airport
    if(validBase(old))return {...initial(),cash:old.cash,flights:old.flights,level:old.level,phase:old.phase,ticks:old.ticks}
  }
  return initial()
}
