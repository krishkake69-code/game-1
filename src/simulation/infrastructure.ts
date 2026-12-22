import {advanceTier} from './tiers'
import type {Hall} from './terminals'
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
  crown?:true
  logistics?:true
  terminalB?:Hall
  terminalC?:Hall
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
  if(plotRequirement(s,plot)||s.cash<stand.cost||!taxiRoute(stand.runway,plot,[plot]).length)return false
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

export const crownWorks={
  crown:{cost:32000,label:'Reclaim Crown apron'},
  terminal:{cost:56000,label:'Build Terminal C'},
  hall:{cost:18000,label:'Extend Crown hall'},
  logistics:{cost:38000,label:'Reclaim logistics district'}
}
export type CrownProject=keyof typeof crownWorks
export function crownRequirement(s:Airport,p:CrownProject){
  const i=s.infrastructure
  if(!Object.hasOwn(crownWorks,p))return 'Unknown project'
  if(!i.sound)return 'Build the Sound Bank runway'
  if(p==='crown'?i.crown:p==='terminal'?i.terminalC:p==='hall'?i.terminalC?.level===2:i.logistics)return 'Complete'
  if(p!=='crown'&&!i.crown)return 'Reclaim Crown apron'
  if((p==='hall'||p==='logistics')&&!i.terminalC)return 'Build Terminal C'
  return s.cash<crownWorks[p].cost?'Insufficient capital':''
}
export function buildCrown(s:Airport,p:CrownProject){
  if(crownRequirement(s,p))return false
  const i=s.infrastructure
  if(p==='crown')i.crown=true
  if(p==='terminal')i.terminalC={level:1,pier:false,rooms:Array(8).fill(null)}
  if(p==='hall')i.terminalC!.level=2
  if(p==='logistics')i.logistics=true
  logCash(s,crownWorks[p].label,-crownWorks[p].cost);advanceTier(s);return true
}
export function plotRequirement(s:Airport,g:Gate){
  const st=stands[g],i=s.infrastructure
  if(st.parcel==='crown'&&!i.crown)return 'Reclaim Crown apron'
  if(st.parcel==='logistics'&&!i.logistics)return 'Reclaim logistics district'
  if(st.terminal==='C'&&!i.terminalC)return 'Build Terminal C'
  return ''
}
