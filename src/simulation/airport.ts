import {airline,atGate,commission,logCash,manifest,quote,routes,settle,serviceHangar,type Airline,type Tail} from './fleet'
import {validAirline} from './validate'
import {catalog,goals,roomCount,type Layout} from './concourse'
export const phases = ['APPROACH','LANDING','TAXI_TO_GATE','PARKED','DISEMBARKING','SERVICING','BOARDING','PUSHBACK','TAXI_TO_RUNWAY','TAKEOFF','DEPARTED'] as const
export type Phase = typeof phases[number]
export const TICK = 0.1
export const UPGRADE = 3500
export const CAPACITY = 24
export const PAYOUT = 1260
export interface Flight {phase:Phase;ticks:number}
export interface Airport extends Flight,Layout,Airline {
  version: 3
  secondary:Flight
  level: 1 | 2
  cash: number
  flights: number
  phase: Phase
  ticks: number
}
export function initial(): Airport {
  return {...airline(),version:3,rooms:Array(8).fill(null),pier:false,secondGate:false,grants:0,secondary:{phase:'DEPARTED',ticks:0},level:1,cash:10000,flights:0,phase:'APPROACH',ticks:0}
}
const times: Record<Phase,number> = {APPROACH:55,LANDING:60,TAXI_TO_GATE:90,PARKED:14,DISEMBARKING:120,SERVICING:35,BOARDING:120,PUSHBACK:25,TAXI_TO_RUNWAY:80,TAKEOFF:80,DEPARTED:25}
export function processing(phase: Phase) { return phase === 'BOARDING' || phase === 'DISEMBARKING' }
export function settlement(s:Airport){
  const a=atGate(s,'A1')??atGate(s,'B2');return a?quote(s,a).net:0
}
export function aircraftFor(s:Airport,f:Flight){return atGate(s,f===s?'A1':'B2')}
function duration(f:Flight,a?:Tail){
  if(a){
    if(processing(f.phase))return 5*manifest(a)
    if(f.phase==='SERVICING')return 35+Math.floor((100-a.condition)/3)
    if(f.phase==='DEPARTED')return (25+Math.floor((routes[a.route].km-200)/8))*a.interval
  }
  return times[f.phase]
}
function rate(s:Airport,f:Flight){
  const crew=aircraftFor(s,f)?.crew
  if(!processing(f.phase))return f.phase==='SERVICING'?1+(crew?.ground??0):1
  const other=f===s?s.secondary:s
  if(s.secondGate&&other.phase===f.phase){
    // Keep serving the manifest already in progress. Gate A breaks exact ties.
    if(other.ticks>f.ticks||(other.ticks===f.ticks&&f===s.secondary))return 0
  }
  return s.level+roomCount(s,f.phase==='BOARDING'?'kiosk':'baggage')+(f.phase==='BOARDING'?crew?.checkin??0:crew?.baggage??0)
}
export function onMovementArea(f:Flight){
  return f.phase==='APPROACH'||f.phase==='LANDING'||f.phase==='TAXI_TO_GATE'||f.phase==='PUSHBACK'||f.phase==='TAXI_TO_RUNWAY'||f.phase==='TAKEOFF'
}
function advance(s:Airport,f:Flight,other?:Flight){
  const a=aircraftFor(s,f);if(!a||(f.phase==='DEPARTED'&&(a.grounded||a.shop||s.suspended.includes(a.route))))return
  const limit=duration(f,a)
  f.ticks+=rate(s,f)
  if(f.ticks<limit)return
  // Hold at the stand or off-map until the entire movement area is clear.
  if((f.phase==='BOARDING'||f.phase==='DEPARTED') && other && onMovementArea(other)){
    f.ticks=limit-1
    return
  }
  if(f.phase==='TAKEOFF')settle(s,a)
  if(f.phase==='DEPARTED'){a.crew={...s.staff};a.cycle=a.flights+1}
  f.phase=phases[(phases.indexOf(f.phase)+1)%phases.length];f.ticks=0
}
export function tick(s:Airport){
  s.elapsed++;serviceHangar(s)
  advance(s,s,s.secondGate?s.secondary:undefined)
  if(s.secondGate)advance(s,s.secondary,s)
}
export function progress(s:Airport,interpolation=0,f:Flight=s){
  return Math.min(1,(f.ticks+interpolation*rate(s,f))/duration(f,aircraftFor(s,f)))
}
export function upgrade(s: Airport) {
  if (s.level !== 1 || s.cash < UPGRADE) return false
  logCash(s,'Terminal extension',-UPGRADE)
  s.level = 2
  return true
}
export function passengers(s: Airport) {
  function arrived(f:Flight){
    const a=aircraftFor(s,f);if(!a)return 0
    const count=manifest(a)
    if(f.phase==='DISEMBARKING')return Math.floor(count*progress(s,0,f))
    return ['SERVICING','BOARDING','PUSHBACK','TAXI_TO_RUNWAY','TAKEOFF'].includes(f.phase)?count:0
  }
  return s.delivered+arrived(s)+(s.secondGate?arrived(s.secondary):0)
}
function validFlight(f:Flight,a?:Tail){
  return !!f && phases.includes(f.phase) && Number.isInteger(f.ticks) && f.ticks>=0 && f.ticks<duration(f,a)
}
function validBase(s:Airport){
  return (s.level===1||s.level===2)&&Number.isSafeInteger(s.cash)&&s.cash>=0&&Number.isSafeInteger(s.flights)&&s.flights>=0
}
export function valid(value:unknown):value is Airport {
  if(!value||typeof value!=='object')return false
  const s=value as Airport
  return s.version===3&&validBase(s)&&validAirline(s)&&validFlight(s,aircraftFor(s,s))&&validFlight(s.secondary,aircraftFor(s,s.secondary))&&typeof s.secondGate==='boolean'&&
    typeof s.pier==='boolean'&&Number.isInteger(s.grants)&&s.grants>=0&&s.grants<=goals.length&&
    Array.isArray(s.rooms)&&s.rooms.length===8&&s.rooms.every((r,i)=>r===null||((s.pier||i<4)&&r&&Object.hasOwn(catalog,r.kind)&&Number.isInteger(r.turn)&&r.turn>=0&&r.turn<4))&&
    !(s.secondGate&&onMovementArea(s)&&onMovementArea(s.secondary))
}
export function decode(value:unknown):Airport|null{
  if(valid(value))return value
  if(!value||typeof value!=='object'||!('version' in value)||(value.version!==1&&value.version!==2))return null
  const old=value as Airport
  if(!validBase(old)||!validFlight(old))return null
  const migrated={...initial(),level:old.level,cash:old.cash,flights:old.flights,delivered:old.flights*24,phase:old.phase,ticks:old.ticks}
  if(value.version===2){
    Object.assign(migrated,{pier:old.pier,rooms:old.rooms,secondGate:old.secondGate,secondary:old.secondary,grants:old.grants})
    if(old.secondGate)commission(migrated)
  }
  for(const a of migrated.fleet){
    a.cycle=(a.gate==='A1'?migrated.phase:migrated.secondary?.phase)==='DEPARTED'?0:1
  }
  return valid(migrated)?migrated:null
}

export function restore(value:unknown):Airport{ return decode(value)??initial() }
