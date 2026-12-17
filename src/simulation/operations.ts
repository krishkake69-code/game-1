import {built,clock,gateIds,type Gate} from './infrastructure'
import {atGate} from './fleet'
import type {Airport,Flight,Phase} from './airport'
import {syncOnboarding} from './onboarding'

export const OP_ACTIONS = {
  prep_gate: {label:'Prepare gate',benefit:'Faster baggage and ground service this flight',phases:['APPROACH','LANDING','TAXI_TO_GATE','PARKED'] as Phase[]},
  expedite_baggage: {label:'Expedite baggage',benefit:'Up to 1.8s faster arrivals',phases:['DISEMBARKING'] as Phase[]},
  coordinate_ground: {label:'Coordinate crew',benefit:'Up to 1.5s faster service',phases:['SERVICING'] as Phase[]},
  prioritize_boarding: {label:'Prioritize boarding',benefit:'Up to 1.8s faster boarding',phases:['BOARDING'] as Phase[]}
} as const

export type OpKind = keyof typeof OP_ACTIONS
export interface OperationsState {
  used: Partial<Record<Gate, Partial<Record<OpKind, number>>>>
}

export function freshOperations(): OperationsState {
  return {used:{}}
}

export function eligibleOp(s:Airport,g:Gate): OpKind | null {
  if(!built(s,g))return null
  const f=clock(s,g),a=atGate(s,g)
  if(!a||a.model==='titan')return null
  for(const kind of Object.keys(OP_ACTIONS) as OpKind[]){
    if((OP_ACTIONS[kind].phases as readonly Phase[]).includes(f.phase)){
      if(s.operations.used[g]?.[kind]===a.cycle)return null
      return kind
    }
  }
  return null
}

export function hasGatePrep(s:Airport,g:Gate): boolean {
  const a=atGate(s,g)
  return !!a && s.operations.used[g]?.prep_gate===a.cycle
}

export function runOperation(
  s:Airport,
  g:Gate,
  kind:OpKind,
  limitFor:(f:Flight,a:ReturnType<typeof atGate>)=>number
): boolean {
  if(!built(s,g))return false
  const f=clock(s,g),a=atGate(s,g)
  if(!a||a.model==='titan'||!(OP_ACTIONS[kind].phases as readonly Phase[]).includes(f.phase))return false
  const gateUsed=s.operations.used[g]??(s.operations.used[g]={})
  if(gateUsed[kind]===a.cycle)return false
  gateUsed[kind]=a.cycle
  if(kind!=='prep_gate'){
    const step=kind==='coordinate_ground'?15:18
    const limit=limitFor(f,a)
    f.ticks=Math.min(Math.max(0,limit-1),f.ticks+step)
  }
  syncOnboarding(s,'boost')
  return true
}

export function validOperations(value:unknown): value is OperationsState {
  if(!value||typeof value!=='object')return false
  const ops=value as OperationsState
  if(!ops.used||typeof ops.used!=='object'||Array.isArray(ops.used))return false
  for(const [g,map] of Object.entries(ops.used)){
    if(!gateIds.includes(g as Gate)||!map||typeof map!=='object'||Array.isArray(map))return false
    for(const [k,v] of Object.entries(map)){
      if(!Object.hasOwn(OP_ACTIONS,k)||!Number.isSafeInteger(v)||v<0)return false
    }
  }
  return true
}
