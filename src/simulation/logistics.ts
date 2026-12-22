import type {Airport,Phase} from './airport'
import {active,atGate,gateGrade,logCash,type Route,type Tail} from './fleet'
import {clock,type Gate} from './infrastructure'
import {advanceTier} from './tiers'

export const jobs={
  greenfield:{name:'General freight',tonnes:26,payment:13200,handling:550,level:1},
  lakeside:{name:'Express dispatch',tonnes:34,payment:18500,handling:1100,level:1},
  coast:{name:'Retail supplies',tonnes:44,payment:31000,handling:1800,level:1},
  metro:{name:'Industrial loads',tonnes:54,payment:53500,handling:2600,level:2},
  aurora:{name:'Priority freight',tonnes:60,payment:89000,handling:4500,level:3}
} as const
export type Job=keyof typeof jobs
export const freightRoute=(r:Route):r is Job=>Object.hasOwn(jobs,r)
export const depots={
  warehouse:{name:'Cargo warehouse',prices:[60000,38000,60000]},
  hangar:{name:'Maintenance hangar',prices:[45000,28000,42000]}
}
export type Depot=keyof typeof depots
export interface Cargo {warehouse:number;hangar:number;deliveries:number;tonnes:number;net:number;onTime:number}
export function depotLock(s:Airport,key:Depot){
  if(!Object.hasOwn(depots,key))return 'Invalid site'
  if((s.tier??1)<4||!s.infrastructure.logistics)return 'Earn Tier 4 and reclaim the logistics district'
  const price=depots[key].prices[s.cargo?.[key]??0]
  return !price?'Fully upgraded':s.cash<price?'Insufficient funds':''
}
export function fitDepot(s:Airport,key:Depot,expected:number){
  if(depotLock(s,key)||expected!==(s.cargo?.[key]??0))return false
  const depot=depots[key]
  logCash(s,depot.name+' · '+(expected+1),-depot.prices[expected])
  const state=s.cargo??={warehouse:0,hangar:0,deliveries:0,tonnes:0,net:0,onTime:0}
  state[key]++;advanceTier(s);return true
}
export function storage(s:Airport){return [0,60,90,120][s.cargo?.warehouse??0]}
export function reserved(s:Airport,except?:Tail){
  let tonnes=0
  for(const t of s.fleet)if(t!==except&&t.model==='titan'&&t.gate&&freightRoute(t.route))tonnes+=jobs[t.route].tonnes
  return tonnes
}
export function cargoStand(g:Gate){return g==='C4'||g==='C5'}
export function cargoLock(s:Airport,a:Tail,g:Gate,r:Route){
  if(!freightRoute(r)||a.model!=='titan')return 'Select a Titan Freighter'
  if(!cargoStand(g)||gateGrade(s,g)<3)return 'Upgrade C4 or C5 to heavy'
  if(!s.unlocked.includes(r)||s.suspended.includes(r))return 'Open the route in Routes'
  if((s.cargo?.warehouse??0)<jobs[r].level)return 'Requires warehouse level '+jobs[r].level
  if(reserved(s,a)+jobs[r].tonnes>storage(s))return 'Increase storage or release another contract'
  if(a.visit||a.shop||active(s,a))return 'Wait for the aircraft to return'
  if(atGate(s,g)&&atGate(s,g)!==a)return 'Occupied stand'
  if(a.gate===g&&a.route===r)return 'Assigned'
  return ''
}
export function cargoWork(a:Tail,phase:Phase){
  if(!freightRoute(a.route))return 1
  return jobs[a.route].tonnes*(phase==='BOARDING'?6:3)
}
export function freightStatus(phase:Phase){
  return phase==='BOARDING'?'Loading freight':phase==='DISEMBARKING'?'Preparing pallets':undefined
}
export function inventory(s:Airport){
  let stored=0
  for(const a of s.fleet)if(a.model==='titan'&&a.gate&&freightRoute(a.route)){
    const f=clock(s,a.gate),tonnes=jobs[a.route].tonnes
    if(f.phase==='DISEMBARKING')stored+=Math.floor(f.ticks/3)
    if(f.phase==='SERVICING')stored+=tonnes
    if(f.phase==='BOARDING')stored+=tonnes-Math.floor(f.ticks/6)
  }
  return stored
}
export function validLogistics(s:Airport){
  const c=s.cargo
  if(c!==undefined&&(!c||!c.warehouse&&c.deliveries>0||!s.infrastructure.logistics||(s.tier??1)<4||
    ![c.warehouse,c.hangar].every(n=>Number.isInteger(n)&&n>=0&&n<=3)||
    ![c.deliveries,c.tonnes,c.onTime].every(n=>Number.isSafeInteger(n)&&n>=0)||
    c.deliveries>s.flights||c.onTime>c.deliveries||c.tonnes>60*c.deliveries||c.tonnes<26*c.deliveries||!Number.isSafeInteger(c.net)))return false
  return reserved(s)<=storage(s)&&s.fleet.every(a=>a.model!=='titan'||(!!c?.warehouse&&freightRoute(a.route)&&!a.event&&
    (!a.gate||(cargoStand(a.gate)&&jobs[a.route].level<=c.warehouse))))
}
