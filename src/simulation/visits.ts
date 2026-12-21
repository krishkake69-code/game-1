import type {Airport} from './airport'
import {active,repair,logCash,type Tail} from './fleet'
import {clock,stands,type Gate} from './infrastructure'
import {holder} from './traffic'

// Keep the original timed route reference for visits already in v6 saves.
const towJunction=19.5
export const bay={x:20.9,z:-14.6,door:-9.1,width:10.4,depth:11}
export const permissionTicks=120
export type Visit={stage:'queue'|'in'|'work'|'ready'|'cleared'|'out';ticks:number;booked:number}
// One arrival without passengers, then a tow to the bay. Taxi back uses the
// owner's stand. Keep both strips clear while crossing the common spine.
export function towTime(g:Gate){return 60+Math.ceil((g==='B2'?82:Math.abs(stands[g].x-towJunction)+Math.abs(stands[g].z+3.7))*1.15)}
export const inboundTime=175
export function bookVisit(s:Airport,id:number,cost:number){
  const a=s.fleet.find(t=>t.id===id)
  if(!a||a.visit||!repair(s,id,cost))return false
  if(a.gate){
    a.visit={stage:'queue',ticks:0,booked:s.elapsed}
    if(!active(s,a)){
      // A serviced aircraft no longer needs its old layover or runway request.
      const f=clock(s,a.gate)
      f.ticks=0;delete f.queued
    }
  }
  return true
}
export function release(s:Airport,id:number){
  const a=s.fleet.find(t=>t.id===id)
  if(!a||a.visit?.stage!=='ready')return false
  a.visit.stage='cleared';a.visit.ticks=0
  return true
}
export function visitStatus(a:Tail){
  const v=a.visit
  if(!v)return ''
  switch(v.stage){
    case 'queue':return 'Waiting for hangar'
    case 'in':return 'To hangar'
    case 'work':return 'Servicing · '+Math.ceil(a.shop/10)+'s'
    case 'ready':return 'Ready to return'+(v.ticks?' · '+Math.ceil(v.ticks/10)+'s':'')
    case 'cleared':return 'Waiting for taxiway'
    case 'out':return 'Back to gate'
  }
}
export function movingVisit(s:Airport){
  return s.fleet.find(a=>a.visit?.stage==='in'||a.visit?.stage==='out')
}
export function needsTaxi(s:Airport){
  let waiting=false
  for(const a of s.fleet){
    if(!a.visit)continue
    if(a.visit.stage==='cleared')return !s.suspended.includes(a.route)
    if(a.visit.stage!=='queue')return a.visit.stage==='in'||a.visit.stage==='out'
    if(!active(s,a))waiting=true
  }
  return waiting
}
export function advanceVisits(s:Airport){
  let candidate:Tail|undefined
  for(const a of s.fleet){
    const v=a.visit
    if(!v||!a.gate)continue
    if(v.stage==='queue'){
      if(!active(s,a)&&(!candidate||candidate.visit!.booked>v.booked))candidate=a
      continue
    }
    if(v.stage==='ready'){if(v.ticks)v.ticks--;return}
    if(v.stage==='cleared'){
      if(!s.suspended.includes(a.route)&&!s.construction?.some(j=>j.id==='runway')&&!holder(s,'main')&&!holder(s,'sound')){v.stage='out';v.ticks=towTime(a.gate)}
      return
    }
    if(v.stage==='work'){
      if(--a.shop===0){
        a.condition=100;a.repairedAt=s.reputation.score
        v.stage='ready';v.ticks=permissionTicks
        logCash(s,'Service complete · SB '+a.id,0)
      }
      return
    }
    if(--v.ticks>0)return
    if(v.stage==='in'){v.stage='work';return}
    delete a.visit
    a.grounded=false
    return a
  }
  if(candidate&&!s.construction?.some(j=>j.id==='runway')&&!holder(s,'main')&&!holder(s,'sound')&&!s.infrastructure.runwayOrder){
    candidate.visit!.stage='in';candidate.visit!.ticks=inboundTime
  }
}
export function validVisits(s:Airport){
  let inside=false
  for(const a of s.fleet){
    const v=a.visit
    if(v===undefined)continue
    if(!v||!a.grounded||!a.gate||!Number.isSafeInteger(v.booked)||v.booked<0||v.booked>s.elapsed||
      !Number.isSafeInteger(v.ticks)||v.ticks<0)return false
    if(v.stage==='queue'){if(!a.shop||v.ticks)return false;continue}
    if(inside||active(s,a))return false
    inside=true
    if(v.stage==='in'||v.stage==='out'){
      if(holder(s,'main')||holder(s,'sound')||!v.ticks||v.ticks>(v.stage==='in'?inboundTime:towTime(a.gate)))return false
    }else if(v.stage==='ready'){if(v.ticks>permissionTicks)return false}
    else if(v.ticks||!['cleared','work'].includes(v.stage))return false
    if(v.stage==='in'||v.stage==='work'){if(!a.shop)return false}
    else if(a.shop||a.condition!==100)return false
  }
  return true
}
