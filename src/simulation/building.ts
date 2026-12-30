import {upgrade,type Airport} from './airport'
import {expand,openGate,place,upgradeRoom,type Facility} from './concourse'
import {clock,buildCrown,buildHarbor,construct,orderRunway,stands,runwayLevel,crownWorks,harborProjects,type ExpansionGate,type Gate,type CrownProject} from './infrastructure'
import {fitDepot} from './logistics'
import {fundSound,holder,soundWorks,type Project} from './traffic'
import {movingVisit} from './visits'
import {hall,type Terminal} from './terminals'
import {improveStand} from './stands'
import {gateGrade,logCash} from './fleet'
import type {RunwayLevel} from '../config/runway'

export interface BuildJob {id:string;cost:number;left:number}
export function buildSeconds(id:string){
  if(id.startsWith('room-')||id.startsWith('upgrade-'))return 4
  if(id==='build-east'||id==='harbor-land'||id==='sound-bank')return 45
  if(id==='crown-crown'||id==='crown-logistics')return 60
  if(id.startsWith('build-'))return 8
  if(id.startsWith('improve-'))return 15
  if(id==='harbor-terminal'||id==='crown-terminal')return 65
  if(id==='sound-pave')return 75
  if(id==='runway'||id==='sound-heavy')return 35
  if(id.startsWith('depot-'))return 30
  return 20
}
const site=(id:string)=>id.replace(/^(room|upgrade)-([ABC]-[0-7]).*$/,'bay-$2')
export function jobAt(s:Airport,id:string){
  return s.construction?.find(j=>site(j.id)===site(id))
}

// These are the existing validated transactions. At quote time they run on an
// isolated snapshot. At handover a prepaid budget replaces the live cash book.
function apply(s:Airport,id:string){
  if(id==='hall')return upgrade(s)
  if(id==='build-B2')return openGate(s)
  if(id==='runway')return orderRunway(s,(runwayLevel(s)+1) as RunwayLevel)
  const [kind,arg,slot,room,turn]=id.split('-')
  if(kind==='room'&&/^room-[ABC]-[0-7]-[a-z]+-[0-3]$/.test(id))
    return place(s,+slot,room as Facility,+turn,arg as Terminal)
  if(kind==='upgrade'&&/^upgrade-[ABC]-[0-7]$/.test(id)){
    const h=hall(s,arg as Terminal)
    return !!h&&upgradeRoom(s,+slot,h.rooms[+slot]?.level??1,arg as Terminal)
  }
  if(slot!==undefined||!arg)return false
  if(kind==='pier'&&/^[ABC]$/.test(arg))return expand(s,arg as Terminal)
  if(kind==='depot'&&(arg==='hangar'||arg==='warehouse'))return fitDepot(s,arg,s.cargo?.[arg]??0)
  if(kind==='build'&&(arg==='east'||Object.hasOwn(stands,arg)))return construct(s,arg as ExpansionGate|'east')
  if(kind==='improve'&&Object.hasOwn(stands,arg))return improveStand(s,arg as Gate,gateGrade(s,arg as Gate)+1)
  if(kind==='harbor'&&Object.hasOwn(harborProjects,arg))return buildHarbor(s,arg as keyof typeof harborProjects)
  if(kind==='crown'&&Object.hasOwn(crownWorks,arg))return buildCrown(s,arg as CrownProject)
  if(kind==='sound'&&Object.hasOwn(soundWorks,arg))return fundSound(s,arg as Project)
  return false
}
function quote(s:Airport,id:string,cost:number){
  if(!Number.isSafeInteger(cost)||cost<=0||cost>1000000||typeof id!=='string'||id.length>48)return
  const copy=structuredClone(s)
  copy.cash=cost
  if(apply(copy,id)&&copy.cash===0)return copy.book.recent[0].label
}
// A terminal level or pier can grant a gate grade. Finish that work before
// buying a separate grade for the same terminal.
export function conflictsWithBuild(s:Airport,id:string){
  const terminal=(key:string)=>key==='hall'||key==='pier-A'?'A':key==='harbor-hall'?'B':key==='crown-hall'?'C':undefined
  const upgrade=(key:string)=>key.startsWith('improve-')?stands[key.slice(8) as Gate]?.terminal:undefined
  return s.construction?.some(j=>!!(terminal(id)&&terminal(id)===upgrade(j.id)||upgrade(id)&&upgrade(id)===terminal(j.id)))
}
export function beginBuild(s:Airport,id:string,cost:number){
  if(s.cash<cost||jobAt(s,id)||conflictsWithBuild(s,id))return false
  const label=quote(s,id,cost)
  if(!label)return false
  logCash(s,'Build · '+label,-cost)
  ;(s.construction??=[]).push({id,cost,left:buildSeconds(id)*10})
  return true
}
export function blocked(s:Airport,id:string){
  if(id==='runway')return !!(holder(s,'main')||movingVisit(s))
  if(id==='sound-heavy')return !!holder(s,'sound')
  if(id.startsWith('improve-')){
    const g=id.slice(8) as Gate
    return clock(s,g).phase!=='DEPARTED'||s.fleet.some(a=>a.gate===g&&a.visit)
  }
  return false
}
export function advanceBuilding(s:Airport){
  const jobs=s.construction
  if(!jobs)return
  for(let n=jobs.length-1;n>=0;n--){
    const job=jobs[n]
    if(blocked(s,job.id)||--job.left>0)continue
    jobs.splice(n,1)
    const funded:Airport={...s,cash:job.cost,book:{...s.book,recent:[]}}
    if(apply(funded,job.id)){
      Object.assign(s,funded,{cash:s.cash,book:s.book})
      logCash(s,'Complete · '+funded.book.recent[0].label,0)
    }else logCash(s,'Work no longer needed · refund',job.cost)
  }
  if(!jobs.length)delete s.construction
}
export const BUILD_ACCEL_TICKS=250
export const BUILD_ACCEL_MIN_TICKS=50
export function canAccelerateBuild(s:Airport,id:string){
  const job=jobAt(s,id)
  return !!job&&job.left>=BUILD_ACCEL_MIN_TICKS
}
export function accelerateBuild(s:Airport,id:string,ticks=BUILD_ACCEL_TICKS){
  const job=jobAt(s,id)
  if(!job||!Number.isSafeInteger(ticks)||ticks<=0||job.left<=1)return 0
  const next=Math.max(1,job.left-ticks)
  const saved=job.left-next
  job.left=next
  return saved
}
export function validBuilding(s:Airport){
  const jobs=s.construction
  if(jobs===undefined)return true
  if(!Array.isArray(jobs)||!jobs.length||jobs.length>80)return false
  const seen=new Set<string>()
  for(const j of jobs){
    if(!j||!Number.isSafeInteger(j.left)||j.left<=0||!quote(s,j.id,j.cost)||j.left>buildSeconds(j.id)*10||seen.has(site(j.id)))return false
    seen.add(site(j.id))
  }
  return !jobs.some(j=>conflictsWithBuild(s,j.id))
}
