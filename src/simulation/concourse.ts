import {advanceTier} from './tiers'
import {commission,logCash} from './fleet'
import type {Airport} from './airport'
import {syncOnboarding} from './onboarding'
export const catalog = {
  kiosk: {name:'Check-in desks',cost:1600,effect:'+1 boarding lane',mark:'CI'},
  baggage: {name:'Baggage claim',cost:1900,effect:'+1 arrivals lane',mark:'BG'},
  cafe: {name:'Harbor café',cost:2400,effect:'+$320 per flight',mark:'CF'},
  lounge: {name:'Window lounge',cost:3000,effect:'+$440 per flight',mark:'LG'}
} as const
export type Facility=keyof typeof catalog
export interface Room {kind:Facility;turn:number}
export interface Layout {
  cash:number; flights:number; rooms:(Room|null)[]; pier:boolean; secondGate:boolean; grants:number
}
export const GATE_COST=6600, PIER_COST=4800
export function roomCount(s:Pick<Layout,'rooms'>,kind?:Facility){let count=0;for(const room of s.rooms)if(room&&(!kind||room.kind===kind))count++;return count}
export function availableBays(s:Pick<Layout,'pier'>){return s.pier?8:4}
export function place(s:Airport,slot:number,kind:Facility,turn:number,terminalB=false){
  const layout=terminalB?s.infrastructure.terminalB:s
  if(!layout)return false
  if(!Number.isInteger(slot)||slot<0||slot>=availableBays(layout)||layout.rooms[slot]||!Object.hasOwn(catalog,kind)||
    !Number.isInteger(turn)||turn<0||turn>3||s.cash<catalog[kind].cost)return false
  layout.rooms[slot]={kind,turn};logCash(s,catalog[kind].name,-catalog[kind].cost);syncOnboarding(s);return true
}
export function moveRoom(s:Pick<Layout,'rooms'|'pier'>,from:number,to:number){
  const room=s.rooms[from]
  if(!room||!Number.isInteger(to)||to<0||to>=availableBays(s)||s.rooms[to])return false
  s.rooms[to]=room;s.rooms[from]=null;return true
}
export function remove(s:Airport,slot:number,terminalB=false){
  const layout=terminalB?s.infrastructure.terminalB:s;if(!layout)return false
  const room=layout.rooms[slot];if(!room)return false
  logCash(s,'Bay refund',Math.floor(catalog[room.kind].cost/2));layout.rooms[slot]=null;return true
}
export function expand(s:Airport,terminalB=false){
  const layout=terminalB?s.infrastructure.terminalB:s
  if(!layout||layout.pier||roomCount(layout)<2||s.cash<PIER_COST)return false
  logCash(s,terminalB?'Harbor pier':'East pier',-PIER_COST);layout.pier=true;return true
}
export function openGate(s:Airport){
  if(s.secondGate||s.flights<1||s.cash<GATE_COST)return false
  logCash(s,'West gate package',-GATE_COST);s.secondGate=true;commission(s);syncOnboarding(s);advanceTier(s);return true
}
export const goals=[
  {title:'Fit out your first bay',target:1,reward:600,value:(s:Layout)=>roomCount(s)},
  {title:'Complete two flights',target:2,reward:1400,value:(s:Layout)=>s.flights},
  {title:'Open Gate B2',target:1,reward:1800,value:(s:Layout)=>Number(s.secondGate)},
  {title:'Extend the concourse',target:1,reward:2000,value:(s:Layout)=>Number(s.pier)},
  {title:'Operate six passenger facilities',target:6,reward:3200,value:(s:Layout)=>roomCount(s)}
]
export function claim(s:Airport){
  const goal=goals[s.grants]
  if(!goal||goal.value(s)<goal.target)return false
  s.grants++;logCash(s,goal.title,goal.reward);return true
}
