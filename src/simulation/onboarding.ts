import {built,clock,gateIds,type Gate} from './infrastructure'
import {atGate,logCash} from './fleet'
import {roomCount} from './concourse'
import type {Airport,Flight} from './airport'

export const ACHIEVEMENTS = {
  first_departure: {title:'First Departure',detail:'Completed your first flight at Seabrook Airfield'}
} as const
export type AchievementId = keyof typeof ACHIEVEMENTS

export interface Onboarding {
  step: number
  done: boolean
  skipped: boolean
  pending: number[]
  rewarded: number[]
  achievements: AchievementId[]
  boosted: Partial<Record<Gate,number>>
}

export const ONBOARDING_REWARDS: Record<number,{label:string;amount:number}> = {
  1: {label:'Onboarding · First service action',amount:150},
  2: {label:'Achievement · First Departure',amount:250},
  3: {label:'Onboarding · First facility built',amount:200},
  4: {label:'Onboarding · Terminal expanded',amount:250}
}

export function freshOnboarding(completed=false):Onboarding {
  return {step:completed?6:0,done:completed,skipped:false,pending:[],rewarded:[],achievements:[],boosted:{}}
}

export function grantAchievement(s:Airport,id:AchievementId):boolean {
  if(s.onboarding.achievements.includes(id))return false
  s.onboarding.achievements.push(id)
  return true
}

function queueReward(s:Airport,step:number){
  const ob=s.onboarding
  if(ob.skipped||ob.rewarded.includes(step)||ob.pending.includes(step))return
  if(Object.hasOwn(ONBOARDING_REWARDS,step))ob.pending.push(step)
}

export function claimOnboarding(s:Airport):number {
  const ob=s.onboarding
  if(!ob.pending.length)return 0
  let total=0
  for(const step of ob.pending){
    if(ob.rewarded.includes(step))continue
    const bonus=ONBOARDING_REWARDS[step]
    if(!bonus)continue
    ob.rewarded.push(step)
    logCash(s,bonus.label,bonus.amount)
    total+=bonus.amount
  }
  ob.pending=[]
  return total
}

export function syncOnboarding(s:Airport,signal?:'inspect'|'boost'|'office'):boolean {
  const ob=s.onboarding
  if(s.flights>=1)grantAchievement(s,'first_departure')
  if(ob.done)return false
  const before=ob.step,beforePending=ob.pending.length
  const a1=clock(s,'A1')
  const a1AtGate=['PARKED','DISEMBARKING','SERVICING','BOARDING'].includes(a1.phase)
  if(ob.step===0&&(a1AtGate||s.flights>=1||signal==='inspect'||signal==='boost'))ob.step=1
  if(ob.step===1&&(signal==='inspect'||signal==='boost'||s.flights>=1||roomCount(s)>=1||s.level===2)){
    ob.step=2;queueReward(s,1)
  }
  if(ob.step===2&&s.flights>=1){
    ob.step=3;grantAchievement(s,'first_departure');queueReward(s,2)
  }
  if(ob.step===3&&roomCount(s)>=1){
    ob.step=4;queueReward(s,3)
  }
  if(ob.step===4&&s.level===2){
    ob.step=5;queueReward(s,4)
  }
  if(ob.step===5&&(s.secondGate||signal==='office')){
    ob.step=6;ob.done=true
  }
  return ob.step!==before||ob.pending.length!==beforePending||ob.done
}

export function skipOnboarding(s:Airport){
  s.onboarding.step=6;s.onboarding.done=true;s.onboarding.skipped=true;s.onboarding.pending=[]
}

export function replayOnboarding(s:Airport){
  s.onboarding.step=0;s.onboarding.done=false;s.onboarding.skipped=false;s.onboarding.pending=[]
}

export function canBoost(s:Airport,g:Gate){
  if(!built(s,g))return false
  const f=clock(s,g),a=atGate(s,g)
  if(!a)return false
  if(f.phase!=='DISEMBARKING'&&f.phase!=='SERVICING'&&f.phase!=='BOARDING')return false
  return s.onboarding.boosted[g]!==a.cycle
}

export function boostTurnaround(s:Airport,g:Gate,limitFor:(f:Flight,a:ReturnType<typeof atGate>)=>number){
  if(!canBoost(s,g))return false
  const f=clock(s,g),a=atGate(s,g)!
  const limit=limitFor(f,a)
  s.onboarding.boosted[g]=a.cycle
  f.ticks=Math.min(Math.max(0,limit-1),f.ticks+15)
  syncOnboarding(s,'boost')
  return true
}

export function validOnboarding(value:unknown):value is Onboarding {
  if(!value||typeof value!=='object')return false
  const ob=value as Onboarding
  if(!Number.isInteger(ob.step)||ob.step<0||ob.step>6)return false
  if(typeof ob.done!=='boolean'||typeof ob.skipped!=='boolean')return false
  if(!Array.isArray(ob.pending)||!ob.pending.every(n=>Number.isInteger(n)&&Object.hasOwn(ONBOARDING_REWARDS,n)))return false
  if(new Set(ob.pending).size!==ob.pending.length)return false
  if(!Array.isArray(ob.rewarded)||!ob.rewarded.every(n=>Number.isInteger(n)&&Object.hasOwn(ONBOARDING_REWARDS,n)))return false
  if(new Set(ob.rewarded).size!==ob.rewarded.length)return false
  if(ob.pending.some(n=>ob.rewarded.includes(n)))return false
  if(!Array.isArray(ob.achievements)||!ob.achievements.every(id=>Object.hasOwn(ACHIEVEMENTS,id)))return false
  if(new Set(ob.achievements).size!==ob.achievements.length)return false
  if(!ob.boosted||typeof ob.boosted!=='object'||Array.isArray(ob.boosted))return false
  return Object.entries(ob.boosted).every(([k,v])=>gateIds.includes(k as Gate)&&Number.isSafeInteger(v)&&v>=0)
}
