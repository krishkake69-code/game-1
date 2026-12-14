export const phases = ['APPROACH','LANDING','TAXI_TO_GATE','PARKED','DISEMBARKING','SERVICING','BOARDING','PUSHBACK','TAXI_TO_RUNWAY','TAKEOFF','DEPARTED'] as const
export type Phase = typeof phases[number]
export const TICK = 0.1
export const UPGRADE = 3500
export const CAPACITY = 24
export const PAYOUT = 1260
export interface Airport {
  version: 1
  level: 1 | 2
  cash: number
  flights: number
  phase: Phase
  ticks: number
}
export function initial(): Airport {
  return {version:1,level:1,cash:10000,flights:0,phase:'APPROACH',ticks:0}
}
const times: Record<Phase,number> = {APPROACH:55,LANDING:60,TAXI_TO_GATE:90,PARKED:14,DISEMBARKING:120,SERVICING:35,BOARDING:120,PUSHBACK:25,TAXI_TO_RUNWAY:80,TAKEOFF:80,DEPARTED:25}
export function processing(phase: Phase) { return phase === 'BOARDING' || phase === 'DISEMBARKING' }
export function tick(s: Airport) {
  s.ticks += processing(s.phase) ? s.level : 1
  if (s.ticks < times[s.phase]) return
  if (s.phase === 'TAKEOFF') { s.cash += PAYOUT; s.flights++ }
  s.phase = phases[(phases.indexOf(s.phase)+1)%phases.length]
  s.ticks = 0
}
export function progress(s: Airport, interpolation=0) {
  return Math.min(1,(s.ticks+interpolation*(processing(s.phase)?s.level:1))/times[s.phase])
}
export function upgrade(s: Airport) {
  if (s.level !== 1 || s.cash < UPGRADE) return false
  s.cash -= UPGRADE
  s.level = 2
  return true
}
export function passengers(s: Airport) {
  return s.flights*CAPACITY + (s.phase==='DISEMBARKING' ? Math.floor(CAPACITY*progress(s)) : ['SERVICING','BOARDING','PUSHBACK','TAXI_TO_RUNWAY','TAKEOFF'].includes(s.phase) ? CAPACITY : 0)
}
export function valid(value: unknown): value is Airport {
  if (!value || typeof value !== 'object') return false
  const s=value as Airport
  return s.version===1 && (s.level===1 || s.level===2) && Number.isSafeInteger(s.cash) && s.cash>=0 &&
    Number.isSafeInteger(s.flights) && s.flights>=0 && phases.includes(s.phase) &&
    Number.isInteger(s.ticks) && s.ticks>=0 && s.ticks<times[s.phase]
}
