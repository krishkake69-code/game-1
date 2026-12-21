import {jobAt} from './building'
import {international} from './international'
import {hall,terminalId,type Selection} from './terminals'
import {advanceTier} from './tiers'
import {commission,logCash} from './fleet'
import type {Airport} from './airport'
import {syncOnboarding} from './onboarding'
export const catalog = {
  kiosk: {name:'Check-in desks',cost:1600,effect:'+1 boarding lane',mark:'CI'},
  baggage: {name:'Baggage claim',cost:1900,effect:'+1 arrivals lane',mark:'BG'},
  cafe: {name:'Harbor café',cost:2400,effect:'+$320 per 24 café customers',mark:'CF'},
  lounge: {name:'Window lounge',cost:3000,effect:'+$440 per 24 lounge guests',mark:'LG'},
  security:{name:'Security checkpoint',cost:4500,effect:'Express screening before boarding',mark:'SC'},
  restroom:{name:'Restrooms',cost:2000,effect:'Passenger comfort and faster arrivals',mark:'WC'},
  restaurant:{name:'Apron restaurant',cost:6500,effect:'Dining sales per departing passenger',mark:'DR'},
  immigration:{name:'Immigration desks',cost:25000,effect:'Crown only · enables overseas travel',mark:'ID'},
  duty:{name:'Duty-free boutique',cost:35000,effect:'Crown · International certification',mark:'DF'},
  premium:{name:'Premium lounge',cost:12000,effect:'Premium access · Domestic certification',mark:'PL'}
} as const
export type Facility=keyof typeof catalog
export interface Room {kind:Facility;turn:number;level?:number}
export interface Layout {
  cash:number; flights:number; rooms:(Room|null)[]; pier:boolean; secondGate:boolean; grants:number
}
export const facilityOps={immigration:175,duty:250,security:42,restroom:24,restaurant:88,premium:140} as const
export function overhead(kind:Facility){return Object.hasOwn(facilityOps,kind)?facilityOps[kind as keyof typeof facilityOps]:0}
export function capacity(layout:Pick<Layout,'rooms'>,kind:Facility){
  let units=0
  for(const r of layout.rooms)if(r?.kind===kind)units+=r.level??1
  return Math.min(8,units===0?0:units===1?4:units===2?6:units+4)
}
export function arrivalLanes(layout:Pick<Layout,'rooms'> & {level:number},baggage:number){
  return layout.level+roomCount(layout,'baggage')+baggage+Number(roomCount(layout,'restroom')>0)
}
export function upgradePrice(room:Room){return Math.round(catalog[room.kind].cost*(room.level??1)/2)}
export function refund(room:Room){
  const level=room.level??1,cost=catalog[room.kind].cost
  return Math.floor((cost+cost*level*(level-1)/4)/2)
}
export function upgradeRoom(s:Airport,slot:number,expected:number,harbor:Selection=false){
  const room=(hall(s,harbor))?.rooms[slot]
  if(!room||!overhead(room.kind)||room.kind==='restroom'||expected!==(room.level??1)||expected>=3||s.cash<upgradePrice(room))return false
  logCash(s,'Upgrade · '+catalog[room.kind].name,-upgradePrice(room));room.level=expected+1;return true
}
export function validRoom(r:Room){
  return !!r&&Object.hasOwn(catalog,r.kind)&&Number.isInteger(r.turn)&&r.turn>=0&&r.turn<4&&
    (r.level===undefined||(!!overhead(r.kind)&&r.kind!=='restroom'&&[1,2,3].includes(r.level)))
}
export const GATE_COST=6600, PIER_COST=4800
export function roomCount(s:Pick<Layout,'rooms'>,kind?:Facility){let count=0;for(const room of s.rooms)if(room&&(!kind||room.kind===kind))count++;return count}
export function availableBays(s:Pick<Layout,'pier'>){return s.pier?8:4}
export function place(s:Airport,slot:number,kind:Facility,turn:number,terminalB:Selection=false){
  const layout=hall(s,terminalB)
  if(!layout)return false
  if((kind==='immigration'||kind==='duty')&&(layout!==s.infrastructure.terminalC||(s.tier??1)<(kind==='duty'?4:3)))return false
  if(!Number.isInteger(slot)||slot<0||slot>=availableBays(layout)||layout.rooms[slot]||!Object.hasOwn(catalog,kind)||
    !Number.isInteger(turn)||turn<0||turn>3||(kind==='premium'&&(s.tier??1)<2)||s.cash<catalog[kind].cost)return false
  layout.rooms[slot]={kind,turn};logCash(s,catalog[kind].name,-catalog[kind].cost);syncOnboarding(s);advanceTier(s);return true
}
export function moveRoom(s:Pick<Layout,'rooms'|'pier'>,from:number,to:number){
  const room=s.rooms[from]
  if(!room||!Number.isInteger(to)||to<0||to>=availableBays(s)||s.rooms[to])return false
  s.rooms[to]=room;s.rooms[from]=null;return true
}
export function remove(s:Airport,slot:number,terminalB:Selection=false){
  const layout=hall(s,terminalB);if(!layout)return false
  const terminal=terminalId(terminalB)
  if(jobAt(s,'bay-'+terminal+'-'+slot)||jobAt(s,'pier-'+terminal)&&roomCount(layout)<=2)return false
  const room=layout.rooms[slot];if(!room)return false
  if(room.kind==='immigration'&&roomCount(layout,'immigration')===1&&s.fleet.some(a=>a.gate&&international(a.route)))return false
  logCash(s,'Bay refund',refund(room));layout.rooms[slot]=null;return true
}
export function expand(s:Airport,terminalB:Selection=false){
  const layout=hall(s,terminalB)
  if(!layout||layout.pier||roomCount(layout)<2||s.cash<PIER_COST)return false
  logCash(s,terminalB==='C'?'Crown pier':terminalB?'Harbor pier':'East pier',-PIER_COST);layout.pier=true;return true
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
