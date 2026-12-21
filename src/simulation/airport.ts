import {advanceBuilding,validBuilding,type BuildJob} from './building'
import {advanceVisits,movingVisit,validVisits} from './visits'
import {recordLeague,standing} from './league'
import {cargoWork,validLogistics} from './logistics'
import {international,heavyCrown,clearGroup} from './international'
import {layoutAt,validHall} from './terminals'
import {holder,reserve,track,validTraffic} from './traffic'
export {onMovementArea} from './traffic'
import {advanceTier} from './tiers'
import {startingReputation,demandPercent,validReputation,type Reputation} from './reputation'
import {dispatchEvent,validOffer,type Offer} from './events'
import {validOffline,type Offline} from './offline'
import {plotRequirement,built,clock,runwayLevel,foundation,stands,gateForClock,gateIds,type Gate,type Infrastructure} from './infrastructure'
import {dispatchCrew,airline,atGate,commission,logCash,manifest,quote,routes,settle,serviceHangar,type Airline,type Tail} from './fleet'
import {validAirline} from './validate'
import {validRoom,arrivalLanes,capacity,goals,roomCount,type Layout} from './concourse'
import {boostTurnaround,freshOnboarding,grantAchievement,syncOnboarding,validOnboarding,type Onboarding} from './onboarding'
import {freshOperations,hasGatePrep,runOperation,validOperations,type OpKind,type OperationsState} from './operations'
import {freshMissions,validMissions,type MissionState} from './missions'
export const phases = ['APPROACH','LANDING','TAXI_TO_GATE','PARKED','DISEMBARKING','SERVICING','BOARDING','PUSHBACK','TAXI_TO_RUNWAY','TAKEOFF','DEPARTED'] as const
export type Phase = typeof phases[number]
export const TICK = 0.1
export const UPGRADE = 3500
export const CAPACITY = 24
export const PAYOUT = 1260
export interface Flight {strip?:"sound";queued?:number;phase:Phase;ticks:number}
export interface Airport extends Flight,Layout,Airline {
  construction?:BuildJob[]
  leagueBest?:number
  offer?:Offer
  offline?:Offline
  tier?:number
  reputation:Reputation
  version: 6
  infrastructure:Infrastructure
  onboarding:Onboarding
  operations:OperationsState
  missions:MissionState
  secondary:Flight
  level: 1 | 2
  cash: number
  flights: number
  phase: Phase
  ticks: number
}
export function initial(): Airport {
  return {...airline(),leagueBest:7,tier:1,reputation:startingReputation(0),version:6,infrastructure:foundation(),onboarding:freshOnboarding(),operations:freshOperations(),missions:freshMissions(),rooms:Array(8).fill(null),pier:false,secondGate:false,grants:0,secondary:{phase:'DEPARTED',ticks:0},level:1,cash:10000,flights:0,phase:'APPROACH',ticks:0}
}
const times: Record<Phase,number> = {APPROACH:55,LANDING:60,TAXI_TO_GATE:90,PARKED:14,DISEMBARKING:120,SERVICING:35,BOARDING:120,PUSHBACK:25,TAXI_TO_RUNWAY:80,TAKEOFF:80,DEPARTED:25}
export function processing(phase: Phase) { return phase === 'BOARDING' || phase === 'DISEMBARKING' }
export function settlement(s:Airport){
  const a=s.fleet.find(t=>t.gate!==null);return a?quote(s,a).net:0
}
export function aircraftFor(s:Airport,f:Flight){const g=gateForClock(s,f);return g?atGate(s,g):undefined}
function layover(a:Tail){return (25+Math.floor((routes[a.route].km-200)/8))*a.interval}
function duration(f:Flight,a?:Tail){
  if(a){
    if(a.model==='titan'&&processing(f.phase))return cargoWork(a,f.phase)
    if(processing(f.phase))return 5*manifest(a)
    if(f.phase==='SERVICING')return 35+Math.floor((100-a.condition)/3)
    if(f.phase==='DEPARTED'&&a.condition===0)return Math.max(100,layover(a))
    if(f.phase==='DEPARTED')return layover(a)
  }
  return times[f.phase]
}
export function estimatedRotation(s:Airport,a:Tail){
  const layout=layoutAt(s,a.gate)
  let total=international(a.route)?Math.ceil(manifest(a)*10/Math.max(1,Math.min(4*(layout.level+roomCount(layout,'kiosk')+a.crew.checkin),6+capacity(layout,'security'),capacity(layout,'immigration')))):0
  for(const phase of phases){
    let speed=1
    if(a.model==='titan'&&processing(phase))speed=s.cargo?.warehouse??1
    else if(phase==='BOARDING')speed=layout.level+roomCount(layout,'kiosk')+a.crew.checkin
    else if(phase==='DISEMBARKING')speed=arrivalLanes(layout,a.crew.baggage)
    if(phase==='SERVICING')speed+=a.crew.ground+Math.max(0,(a.gate?s.infrastructure.grades?.[a.gate]??1:1)-1)
    total+=Math.ceil(duration({phase,ticks:0},a)/speed)
  }
  return Math.round(total*TICK)
}
function rate(s:Airport,f:Flight,own:Gate,a?:Tail){
  if(!processing(f.phase)&&f.phase!=='SERVICING')return 1
  const crew=a?.crew,prep=hasGatePrep(s,own)?1:0
  if(!processing(f.phase))return f.phase==='SERVICING'?1+(crew?.ground??0)+prep+Math.max(0,(s.infrastructure.grades?.[own]??1)-1):1
  // A loaded tail waiting for pushback has already released its check-in lane.
  if(s.infrastructure.sound&&f.queued!==undefined)return 1
  if(a?.model==='titan')return s.cargo?.warehouse??1
  const layout=layoutAt(s,own)
  for(const g of gateIds){
    if(!built(s,g)||g===own||stands[g].terminal!==stands[own].terminal)continue
    const other=clock(s,g)
    if(other.phase!==f.phase||atGate(s,g)?.model==='titan')continue
    if(s.infrastructure.sound&&other.queued!==undefined)continue
    if(other.ticks>f.ticks||(other.ticks===f.ticks&&gateIds.indexOf(g)<gateIds.indexOf(own)))return 0
  }
  return f.phase==='BOARDING'?layout.level+roomCount(layout,'kiosk')+(crew?.checkin??0):arrivalLanes(layout,crew?.baggage??0)+prep
}
function startCycle(s:Airport,a:Tail,g:Gate){
  delete a.screening
  if(a.model!=='titan')dispatchEvent(s,a)
  a.demandPct=demandPercent(s.reputation.score)
  a.processingTicks=0;a.holdTicks=a.arrivalHold??0;delete a.arrivalHold
  a.crew=dispatchCrew(s,g)
  if(a.model==='titan')a.crew.checkin=a.crew.baggage=0
  a.cycle=a.flights+1
}
function advance(s:Airport,g:Gate){
  const f=clock(s,g)
  const a=atGate(s,g);if(!a||(f.phase==='DEPARTED'&&(a.grounded||a.shop||s.construction?.some(j=>j.id==='improve-'+g)||s.suspended.includes(a.route))))return
  // Routine line maintenance is already included in flight upkeep. A critical
  // aircraft must wait for a safety patch before taking a new rotation. This
  // never books a full overhaul or charges cash, even for a stranded starter.
  if(f.phase==='DEPARTED'&&a.condition===0){
    if(++f.ticks<100)return
    a.condition=5;f.ticks=0
    return
  }
  const limit=duration(f,a)
  if(processing(f.phase))a.processingTicks=(a.processingTicks??0)+1
  const work=rate(s,f,g,a)
  if(f.phase==='BOARDING'&&international(a.route)&&(!work||!clearGroup(a,layoutAt(s,g),work,manifest(a))))return
  if(f.phase==='SERVICING'&&a.model!=='titan'){
    const lanes=capacity(layoutAt(s,g),'security')
    if(lanes)a.screening=Math.min(manifest(a)*10,(a.screening??0)+lanes)
  }
  if(f.phase==='BOARDING'&&work&&a.screening){
    const screened=Math.min(Math.floor(a.screening/10),work)
    f.ticks+=screened;a.screening-=screened*10
  }
  f.ticks+=work
  if(f.ticks<limit)return
  if((f.phase==='BOARDING'||f.phase==='DEPARTED')&&!reserve(s,g,a)){
    if(f.phase==='BOARDING')a.holdTicks=(a.holdTicks??0)+1
    else a.arrivalHold=(a.arrivalHold??0)+1
    f.ticks=limit-1;return
  }
  if(f.phase==='TAKEOFF'){settle(s,a);delete a.clearance}
  if(f.phase==='TAKEOFF'||f.phase==='TAXI_TO_GATE')delete f.strip
  if(f.phase==='DEPARTED')startCycle(s,a,g)
  f.phase=phases[(phases.indexOf(f.phase)+1)%phases.length];f.ticks=0
}
export function boostGate(s:Airport,g:Gate){return boostTurnaround(s,g,duration)}
export function performOp(s:Airport,g:Gate,kind:OpKind){return runOperation(s,g,kind,duration)}
export function tick(s:Airport){
  const previous=s.flights
  s.elapsed++;serviceHangar(s);track(s)
  advanceBuilding(s)
  const returned=advanceVisits(s)
  if(returned?.gate){
    const f=clock(s,returned.gate)
    startCycle(s,returned,returned.gate)
    f.phase='SERVICING';f.ticks=0
  }
  if(s.infrastructure.runwayOrder&&!holder(s,'main')&&!movingVisit(s)){
    s.infrastructure.runway=s.infrastructure.runwayOrder;delete s.infrastructure.runwayOrder;advanceTier(s)
  }
  const start=gateIds.indexOf(s.infrastructure.next)
  for(let i=0;i<gateIds.length;i++){
    const g=gateIds[(start+i)%gateIds.length]
    if(built(s,g))advance(s,g)
  }
  syncOnboarding(s)
  if(previous!==s.flights)recordLeague(s)
}
export function progress(s:Airport,interpolation=0,f:Flight=s){
  const g=gateForClock(s,f)!,a=atGate(s,g)
  return Math.min(1,(f.ticks+interpolation*rate(s,f,g,a))/duration(f,a))
}
export function upgrade(s: Airport) {
  if (s.level !== 1 || s.cash < UPGRADE) return false
  logCash(s,'Terminal extension',-UPGRADE)
  s.level = 2
  syncOnboarding(s)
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
  if(s.leagueBest!==undefined&&!validRank(s.leagueBest))return false
  if(s.tier!==undefined&&![1,2,3,4,5].includes(s.tier))return false
  if(!validReputation(s.reputation,s.flights))return false
  if(s.offer!==undefined&&!validOffer(s))return false
  const infra=s.infrastructure
  if((s.offline!==undefined&&!validOffline(s.offline))||s.version!==6||!validOnboarding(s.onboarding)||!validOperations(s.operations)||!validMissions(s.missions)||!infra||typeof infra.east!=='boolean'||!gateIds.includes(infra.next)||!infra.stands||typeof infra.stands!=='object'||Array.isArray(infra.stands))return false
  if(infra.grades!==undefined&&(!infra.grades||typeof infra.grades!=='object'||Array.isArray(infra.grades)||!Object.entries(infra.grades).every(([g,n])=>gateIds.includes(g as Gate)&&built(s,g as Gate)&&[2,3].includes(n))))return false
  if(infra.runway!==undefined&&![1,2,3].includes(infra.runway))return false
  if(infra.runwayOrder!==undefined&&(![2,3].includes(infra.runwayOrder)||infra.runwayOrder!==(infra.runway??1)+1))return false
  if(infra.harbor!==undefined&&(typeof infra.harbor!=='boolean'||infra.harbor&&!infra.east))return false
  if(infra.crown!==undefined&&(infra.crown!==true||!infra.sound))return false
  if(infra.terminalC!==undefined&&(!infra.crown||!validHall(infra.terminalC,validRoom)))return false
  if(infra.terminalC?.rooms.some(r=>r?.kind==='duty')&&(s.tier??1)<4)return false
  if(infra.logistics!==undefined&&(infra.logistics!==true||!infra.terminalC))return false
  const b=infra.terminalB
  if(b!==undefined&&(!infra.harbor||!validHall(b,validRoom)))return false
  if(!Object.keys(infra.stands).every(k=>k!=='A1'&&k!=='B2'&&Object.hasOwn(stands,k)&&infra.east&&(stands[k as Gate].terminal!=='B'||b)&&!plotRequirement(s,k as Gate)))return false
  if((s.tier??1)>=4&&(!infra.terminalC||!infra.sound||infra.runway!==3||!heavyCrown(s)||gateIds.filter(g=>built(s,g)).length<8))return false
  if(s.tier===5&&(!s.cargo?.deliveries||!s.cargo.hangar||!s.internationalFlights||infra.sound!==3||!gateIds.every(g=>built(s,g))))return false
  if(infra.east&&(!s.secondGate||s.level!==2))return false
  if([s,infra.terminalB].some(h=>h?.rooms&&Array.isArray(h.rooms)&&h.rooms.some(r=>r?.kind==='immigration'||r?.kind==='duty')))return false
  return validBase(s)&&validAirline(s)&&validLogistics(s)&&validFlight(s,aircraftFor(s,s))&&validFlight(s.secondary,aircraftFor(s,s.secondary))&&typeof s.secondGate==='boolean'&&
    typeof s.pier==='boolean'&&Number.isInteger(s.grants)&&s.grants>=0&&s.grants<=goals.length&&
    Array.isArray(s.rooms)&&s.rooms.length===8&&s.rooms.every((r,i)=>r===null||((s.pier||i<4)&&validRoom(r)))&&
    gateIds.every(g=>!built(s,g)||validFlight(clock(s,g),atGate(s,g)))&&
    validTraffic(s)&&validVisits(s)&&validBuilding(s)
}
function withOnboarding(candidate:Record<string,unknown>):Airport|null{
  const flights=Number(candidate.flights??0),grants=Number(candidate.grants??0),level=Number(candidate.level??1)
  const secondGate=Boolean(candidate.secondGate),rooms=Array.isArray(candidate.rooms)?candidate.rooms:[]
  const progressed=flights>0||grants>0||level>1||secondGate||rooms.some(Boolean)
  const upgraded={...candidate,reputation:candidate.reputation??startingReputation(flights),version:6,onboarding:candidate.version===5?candidate.onboarding:freshOnboarding(progressed),operations:freshOperations(),missions:freshMissions()} as Airport
  if(flights>0)grantAchievement(upgraded,'first_departure')
  if(!valid(upgraded))return null
  upgraded.infrastructure.runway??=runwayLevel(upgraded);advanceTier(upgraded);return upgraded
}
function validRank(rank:unknown){return typeof rank==='number'&&Number.isInteger(rank)&&rank>=1&&rank<=7}
export function decode(value:unknown):Airport|null{
  // A missing or damaged optional league field must never erase an airport.
  if(value&&typeof value==='object'&&'leagueBest' in value&&!validRank(value.leagueBest)){
    const {leagueBest,...airport}=value
    value=airport
  }
  const airport=decodeAirport(value)
  if(airport&&airport.leagueBest===undefined)airport.leagueBest=standing(airport).rank
  return airport
}
function decodeAirport(value:unknown):Airport|null{
  if(value&&typeof value==='object'&&'offline' in value&&!validOffline(value.offline as Offline)){
    const recovered={...value};delete recovered.offline
    return decode(recovered)
  }
  if(value&&typeof value==='object'&&'version' in value&&value.version===6&&!('reputation' in value)&&'flights' in value&&typeof value.flights==='number'){
    value={...value,reputation:startingReputation(value.flights)}
  }
  if(valid(value)){value.infrastructure.runway??=runwayLevel(value);advanceTier(value);return value}
  if(value&&typeof value==='object'&&'version' in value&&(value.version===4||value.version===5)){
    return withOnboarding(value as Record<string,unknown>)
  }
  if(value&&typeof value==='object'&&'version' in value&&value.version===3){
    return withOnboarding({...value,infrastructure:{...foundation(),runway:undefined}})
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
    delete a.demandPct
    a.cycle=(a.gate==='A1'?migrated.phase:migrated.secondary?.phase)==='DEPARTED'?0:1
  }
  const progressed=migrated.flights>0||migrated.grants>0||migrated.level>1||migrated.secondGate||migrated.rooms.some(Boolean)
  migrated.reputation=startingReputation(migrated.flights)
  migrated.onboarding=freshOnboarding(progressed)
  if(migrated.flights>0)grantAchievement(migrated,'first_departure')
  if(!valid(migrated))return null
  advanceTier(migrated);recordLeague(migrated);return migrated
}

export function restore(value:unknown):Airport{ return decode(value)??initial() }
