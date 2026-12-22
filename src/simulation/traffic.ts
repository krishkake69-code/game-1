import {needsTaxi} from './visits'
import {advanceTier} from './tiers'
import {atGate,logCash,models,routes,type Tail} from './fleet'
import {built,clock,gateIds,runwayLevel,stands,type Gate} from './infrastructure'
import type {Airport,Flight} from './airport'

export const strips={
  main:{name:'09 / 27',x:0,z:5,heading:90,entry:'eastRunway / westRunway',fee:24,capacity:1},
  sound:{name:'09R / 27L',x:110,z:22,heading:90,entry:'soundEntry',fee:72,capacity:1}
} as const
export type Strip=keyof typeof strips
export interface Traffic {age:number;main:number;sound:number;parallel:number}
export const soundWorks={bank:35000,pave:155000,heavy:48000}
export type Project=keyof typeof soundWorks
export function requirement(s:Airport,p:Project){
  const i=s.infrastructure
  if(!Object.hasOwn(soundWorks,p))return 'Unknown project'
  if((s.tier??1)<3||!i.terminalB)return 'Requires National Aviation Hub and Terminal B'
  if(p==='bank'&&i.bank||p==='pave'&&i.sound||p==='heavy'&&(i.sound===3||i.soundOrder))return 'Already funded'
  if(p!=='bank'&&!i.bank)return 'Reclaim Sound Bank first'
  if(p==='heavy'&&(!i.sound||runwayLevel(s)<3))return 'Build both strips and upgrade 09 / 27 to heavy'
  return s.cash<soundWorks[p]?'Insufficient capital':''
}
export function fundSound(s:Airport,p:Project){
  if(requirement(s,p))return false
  const i=s.infrastructure
  logCash(s,'Sound Bank · '+p,-soundWorks[p])
  if(p==='bank')i.bank=true
  if(p==='pave'){i.sound=2;i.traffic={age:0,main:0,sound:0,parallel:0}}
  if(p==='heavy')i.soundOrder=true
  return true
}
export function onMovementArea(f:Flight){
  return !!f&&(f.phase==='APPROACH'||f.phase==='LANDING'||f.phase==='TAXI_TO_GATE'||f.phase==='PUSHBACK'||f.phase==='TAXI_TO_RUNWAY'||f.phase==='TAKEOFF')
}
export function eligible(s:Airport,g:Gate,a:Tail,strip:Strip){
  const route=routes[a.route]
  const grade=Math.max(models[a.model].grade,'runway' in route?route.runway:1)
  return strip==='main'?runwayLevel(s)>=grade:stands[g].x>=40&&(s.infrastructure.sound??0)>=grade
}
// Both strips reserve their entire roll, entry, pushback and trunk interval
// atomically. Adjacent 14-unit stands clear the 12.7-unit swept diameter.
export function conflicts(main:Gate,sound:Gate){
  return Math.min(98,stands[sound].x)-Math.max(main==='B2'?62:18,stands[main].x)<13
}
export function holder(s:Airport,strip:Strip){
  for(const g of gateIds)if(built(s,g)){
    const f=clock(s,g)
    if(onMovementArea(f)&&(f.strip??'main')===strip)return g
  }
}
function available(s:Airport,g:Gate,a:Tail,strip:Strip){
  if(s.construction?.some(j=>j.id===(strip==='main'?'runway':'sound-heavy')))return false
  if(needsTaxi(s)||!eligible(s,g,a,strip)||(strip==='main'?s.infrastructure.runwayOrder:s.infrastructure.soundOrder))return false
  for(const k of gateIds){
    if(k===g||!built(s,k))continue
    const f=clock(s,k)
    if(onMovementArea(f)){
      if((f.strip??'main')===strip||(strip==='main'?conflicts(g,k):conflicts(k,g)))return false
    }
    // Drain a congested crossing for the oldest waiting request.
    if(s.infrastructure.sound&&f.queued!==undefined&&s.elapsed-f.queued>=400&&f.queued<(clock(s,g).queued??s.elapsed)){
      const tail=atGate(s,k)
      if(tail&&(f.phase==='BOARDING'||(!tail.grounded&&!tail.shop&&!s.suspended.includes(tail.route))))return false
    }
  }
  return true
}
export function reserve(s:Airport,g:Gate,a:Tail){
  const f=clock(s,g)
  const first=s.infrastructure.sound&&stands[g].x>=70?'sound':'main'
  const other=first==='main'?'sound':'main'
  const strip=available(s,g,a,first)?first:s.infrastructure.sound&&available(s,g,a,other)?other:null
  if(!strip){f.queued??=s.elapsed;return false}
  delete f.queued
  if(strip==='sound')f.strip=strip
  s.infrastructure.next=gateIds[(gateIds.indexOf(g)+1)%gateIds.length]
  return true
}
export function track(s:Airport){
  const i=s.infrastructure,t=i.traffic??={age:0,main:0,sound:0,parallel:0}
  let main=false,sound=false
  for(const g of gateIds){
    if(!built(s,g))continue
    const f=clock(s,g)
    if(!onMovementArea(f))continue
    if(f.strip)sound=true
    else main=true
    if(!i.sound||main&&sound)break
  }
  t.age++
  if(main)t.main++
  if(sound)t.sound++
  if(main&&sound)t.parallel++
  if(i.soundOrder&&!sound){i.sound=3;delete i.soundOrder;advanceTier(s)}
}
export function validTraffic(s:Airport){
  const i=s.infrastructure,t=i.traffic
  if(i.bank!==undefined&&(i.bank!==true||!i.terminalB||(s.tier??1)<3))return false
  if(i.sound!==undefined&&(!i.bank||![2,3].includes(i.sound)||i.sound>runwayLevel(s)||!t))return false
  if(i.soundOrder!==undefined&&(i.soundOrder!==true||i.sound!==2||runwayLevel(s)!==3))return false
  if(t!==undefined&&(!t||(!i.sound&&t.sound!==0)||![t.main,t.sound,t.age,t.parallel].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=t.age)||t.age>s.elapsed||t.parallel>Math.min(t.main,t.sound)))return false
  let main:Gate|undefined,sound:Gate|undefined
  for(const g of gateIds)if(built(s,g)){
    const f=clock(s,g)
    if(f.queued!==undefined&&(!Number.isSafeInteger(f.queued)||f.queued<0||f.queued>s.elapsed||!['DEPARTED','BOARDING'].includes(f.phase)))return false
    if(f.strip!==undefined){
      const a=atGate(s,g)
      if(sound||f.strip!=='sound'||!onMovementArea(f)||!a||!eligible(s,g,a,'sound'))return false
      sound=g
    }else if(onMovementArea(f)){
      if(main)return false
      main=g
    }
  }
  return !(main&&sound&&conflicts(main,sound))
}
