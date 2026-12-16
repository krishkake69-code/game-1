import {advanceTier} from './tiers'
import type {Room} from './concourse'
import {runways,type RunwayLevel} from '../config/runway'
import type {Airport,Flight} from './airport'
import {logCash,models} from './fleet'
import {taxiRoute} from './taxiway'

import {stands,gateIds,parcelCost,type Gate,type ExpansionGate} from '../config/airfield'
export {stands,gateIds,parcelCost,type Gate,type ExpansionGate} from '../config/airfield'
export interface Infrastructure{
  bank?:true
  sound?:2|3
  soundOrder?:true
  traffic?:import('./traffic').Traffic
  runway?:RunwayLevel
  runwayOrder?:RunwayLevel
  harbor?:boolean
  terminalB?:{level:1|2;pier:boolean;rooms:(Room|null)[]}
  grades?:Partial<Record<Gate,number>>
  east:boolean
  stands:Partial<Record<ExpansionGate,Flight>>
  next:Gate
}
export function foundation():Infrastructure{return {runway:1,east:false,stands:{},next:'A1'}}
export function built(s:Airport,g:Gate){
  if(g==='A1')return true
  if(g==='B2')return s.secondGate
  return Object.hasOwn(s.infrastructure.stands,g)
}
// Keep legacy flight clocks in place. New stands own their clock from construction.
export function clock(s:Airport,g:Gate):Flight{
  if(g==='A1')return s
  if(g==='B2')return s.secondary
  return s.infrastructure.stands[g]!
}
export function gateForClock(s:Airport,f:Flight){
  for(const id of gateIds)if(clock(s,id)===f)return id
  return undefined
}
export function construct(s:Airport,plot:'east'|ExpansionGate){
  if(plot==='east'){
    if(s.infrastructure.east||s.level<2||!s.secondGate||s.cash<parcelCost)return false
    logCash(s,'East apron reclamation',-parcelCost);s.infrastructure.east=true;return true
  }
  if(!Object.hasOwn(stands,plot)||!s.infrastructure.east||(stands[plot].terminal==='B'&&!s.infrastructure.terminalB)||built(s,plot))return false
  const stand=stands[plot]
  if(s.cash<stand.cost||!taxiRoute(stand.runway,plot,[plot]).length)return false
  logCash(s,'Build stand '+plot,-stand.cost)
  s.infrastructure.stands[plot]={phase:'DEPARTED',ticks:0}
  advanceTier(s);return true
}

export function runwayLevel(s:Airport):RunwayLevel{
  // Older airports retain runway clearance for their existing assigned fleet.
  return s.infrastructure.runway??Math.max(1,...s.fleet.filter(a=>a.gate).map(a=>models[a.model]?.grade??1)) as RunwayLevel
}
export function orderRunway(s:Airport,target:RunwayLevel){
  if(!Object.hasOwn(runways,target)||target!==runwayLevel(s)+1||s.infrastructure.runwayOrder||s.cash<runways[target].price)return false
  logCash(s,runways[target].name+' extension',-runways[target].price)
  s.infrastructure.runwayOrder=target;return true
}

export const harborProjects={land:16000,terminal:22000,hall:7500} as const
export function buildHarbor(s:Airport,project:keyof typeof harborProjects){
  const i=s.infrastructure,price=harborProjects[project]
  if(!price||s.cash<price)return false
  if(project==='land'){if(!i.east||i.harbor)return false;i.harbor=true}
  else if(project==='terminal'){if(!i.harbor||i.terminalB)return false;i.terminalB={level:1,pier:false,rooms:Array(8).fill(null)}}
  else {if(i.terminalB?.level!==1)return false;i.terminalB.level=2}
  logCash(s,'Harbor district · '+project,-price);advanceTier(s);return true
}
