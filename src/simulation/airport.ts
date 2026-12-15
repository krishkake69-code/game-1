import {built,clock,foundation,gateForClock,gateIds,type Gate,type Infrastructure} from './infrastructure'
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
  version: 4
  infrastructure:Infrastructure
  secondary:Flight
  level: 1 | 2
  cash: number
  flights: number
  phase: Phase
  ticks: number
}
export function initial(): Airport {
  return {...airline(),version:4,infrastructure:foundation(),rooms:Array(8).fill(null),pier:false,secondGate:false,grants:0,secondary:{phase:'DEPARTED',ticks:0},level:1,cash:10000,flights:0,phase:'APPROACH',ticks:0}
}
const times: Record<Phase,number> = {APPROACH:55,LANDING:60,TAXI_TO_GATE:90,PARKED:14,DISEMBARKING:120,SERVICING:35,BOARDING:120,PUSHBACK:25,TAXI_TO_RUNWAY:80,TAKEOFF:80,DEPARTED:25}
export function processing(phase: Phase) { return phase === 'BOARDING' || phase === 'DISEMBARKING' }
export function settlement(s:Airport){
  const a=s.fleet.find(t=>t.gate!==null);return a?quote(s,a).net:0
}
export function aircraftFor(s:Airport,f:Flight){const g=gateForClock(s,f);return g?atGate(s,g):undefined}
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
  const own=gateForClock(s,f)!
  for(const g of gateIds){
    if(!built(s,g)||g===own)continue
    const other=clock(s,g)
    if(other.phase===f.phase&&(other.ticks>f.ticks||(other.ticks===f.ticks&&gateIds.indexOf(g)<gateIds.indexOf(own))))return 0
  }
  return s.level+roomCount(s,f.phase==='BOARDING'?'kiosk':'baggage')+(f.phase==='BOARDING'?crew?.checkin??0:crew?.baggage??0)
}
export function onMovementArea(f:Flight){
  return f.phase==='APPROACH'||f.phase==='LANDING'||f.phase==='TAXI_TO_GATE'||f.phase==='PUSHBACK'||f.phase==='TAXI_TO_RUNWAY'||f.phase==='TAKEOFF'
}
function advance(s:Airport,g:Gate){
  const f=clock(s,g)
  const a=aircraftFor(s,f);if(!a||(f.phase==='DEPARTED'&&(a.grounded||a.shop||s.suspended.includes(a.route))))return
  const limit=duration(f,a)
  f.ticks+=rate(s,f)
  if(f.ticks<limit)return
  // Hold at the stand or off-map until the entire movement area is clear.
  if(f.phase==='BOARDING'||f.phase==='DEPARTED'){
    for(const id of gateIds){
      if(id!==g&&built(s,id)&&onMovementArea(clock(s,id))){f.ticks=limit-1;return}
    }
    s.infrastructure.next=gateIds[(gateIds.indexOf(g)+1)%gateIds.length]
  }
  if(f.phase==='TAKEOFF')settle(s,a)
  if(f.phase==='DEPARTED'){a.crew={...s.staff};a.cycle=a.flights+1}
  f.phase=phases[(phases.indexOf(f.phase)+1)%phases.length];f.ticks=0
}
export function tick(s:Airport){
  s.elapsed++;serviceHangar(s)
  const start=gateIds.indexOf(s.infrastructure.next)
  for(let i=0;i<gateIds.length;i++){
    const g=gateIds[(start+i)%gateIds.length]
    if(built(s,g))advance(s,g)
  }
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
  let total=s.delivered;for(const g of gateIds)if(built(s,g))total+=arrived(clock(s,g));return total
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
  const infra=s.infrastructure
  if(s.version!==4||!infra||typeof infra.east!=='boolean'||!gateIds.includes(infra.next)||!infra.stands||typeof infra.stands!=='object'||Array.isArray(infra.stands))return false
  if(!Object.keys(infra.stands).every(k=>(k==='A2'||k==='A3')&&infra.east))return false
  if(infra.east&&(!s.secondGate||s.level!==2))return false
  return validBase(s)&&validAirline(s)&&validFlight(s,aircraftFor(s,s))&&validFlight(s.secondary,aircraftFor(s,s.secondary))&&typeof s.secondGate==='boolean'&&
    typeof s.pier==='boolean'&&Number.isInteger(s.grants)&&s.grants>=0&&s.grants<=goals.length&&
    Array.isArray(s.rooms)&&s.rooms.length===8&&s.rooms.every((r,i)=>r===null||((s.pier||i<4)&&r&&Object.hasOwn(catalog,r.kind)&&Number.isInteger(r.turn)&&r.turn>=0&&r.turn<4))&&
    gateIds.every(g=>!built(s,g)||validFlight(clock(s,g),atGate(s,g)))&&
    gateIds.filter(g=>built(s,g)&&onMovementArea(clock(s,g))).length<=1
}
export function decode(value:unknown):Airport|null{
  if(valid(value))return value
  if(value&&typeof value==='object'&&'version' in value&&value.version===3){
    const candidate={...value,version:4,infrastructure:foundation()}
    return valid(candidate)?candidate:null
  }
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
