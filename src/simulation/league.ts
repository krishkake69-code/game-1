import {UPGRADE,type Airport} from './airport'
import {catalog,PIER_COST,upgradePrice} from './concourse'
import {models,routes} from './fleet'
import {built,crownWorks,gateIds,harborProjects,parcelCost,runwayLevel,stands} from './infrastructure'
import {runways} from '../config/runway'
import {depots} from './logistics'
import {gateWorks} from './stands'
import {soundWorks} from './traffic'

// Strongest first. Increasing base and growth with strength keeps the rival
// order fixed, so one best rank remembers every rival passed, including ties lost.
export const rivals=[
  {name:'Titan Global',base:1000000,rate:4500},
  {name:'Atlas Airways',base:500000,rate:1700},
  {name:'Horizon Air',base:250000,rate:630},
  {name:'AeroNova',base:100000,rate:220},
  {name:'CloudJet',base:50000,rate:120},
  {name:'SkySwift',base:25000,rate:55}
] as const
export type Rival=typeof rivals[number]
export const growthLimit=360*600
export function rivalValue(r:Rival,ticks:number){
  return r.base+Math.floor(Math.min(ticks,growthLimit)*r.rate/600)
}

// Replacement value of unique assets. No value for inherited ground or
// automatic gate grades. B2's package is represented by its plane and route.
export function airlineValue(s:Airport){
  const i=s.infrastructure
  let value=s.cash
  if(s.construction)for(const j of s.construction)value+=j.cost
  for(const a of s.fleet)value+=models[a.model].price
  for(const route of s.unlocked)value+=routes[route].price
  if(s.level===2)value+=UPGRADE
  if(i.east)value+=parcelCost
  if(i.harbor)value+=harborProjects.land
  if(i.terminalB)value+=harborProjects.terminal+(i.terminalB.level===2?harborProjects.hall:0)
  if(i.crown)value+=crownWorks.crown.cost
  if(i.terminalC)value+=crownWorks.terminal.cost+(i.terminalC.level===2?crownWorks.hall.cost:0)
  if(i.logistics)value+=crownWorks.logistics.cost
  const main=i.runwayOrder??runwayLevel(s)
  if(main>=2)value+=runways[2].price
  if(main===3)value+=runways[3].price
  if(i.bank)value+=soundWorks.bank
  if(i.sound)value+=soundWorks.pave
  if(i.sound===3||i.soundOrder)value+=soundWorks.heavy
  for(const gate of gateIds){
    if(!built(s,gate))continue
    if(gate!=='B2')value+=stands[gate].cost
    const grade=i.grades?.[gate]??1
    for(let level=2;level<=grade;level++)value+=gateWorks[level].cost
  }
  for(const hall of [s,i.terminalB,i.terminalC]){
    if(!hall)continue
    if(hall.pier)value+=PIER_COST
    for(const room of hall.rooms){
      if(!room)continue
      value+=catalog[room.kind].cost
      for(let level=1;level<(room.level??1);level++)value+=upgradePrice({...room,level})
    }
  }
  for(const id of ['warehouse','hangar'] as const)
    for(let n=0;n<(s.cargo?.[id]??0);n++)value+=depots[id].prices[n]
  return value
}
export function standing(s:Airport){
  const value=airlineValue(s)
  let rank=1
  for(const rival of rivals)if(value<=rivalValue(rival,s.elapsed))rank++
  const next: Rival|undefined=rivals[rank-2]
  const target=next?rivalValue(next,s.elapsed)+1:0
  return {value,rank,next,target,gap:Math.max(0,target-value)}
}
export function recordLeague(s:Airport){
  if(s.leagueBest===1)return false
  const rank=standing(s).rank
  if(rank>=(s.leagueBest??7))return false
  s.leagueBest=rank
  return true
}

// Rivals never cross one another. A permanent personal best is also the
// complete record of defeated rivals, independent of airport certifications.
export const leagueTitles=[
  {rank:6,name:'Regional Rookie'},
  {rank:5,name:'Domestic Challenger'},
  {rank:4,name:'National Champion'},
  {rank:2,name:'International Tycoon'},
  {rank:1,name:'Airport Billionaire'}
] as const
export function earnedTitle(best:number){
  return leagueTitles.filter(t=>best<=t.rank).at(-1)?.name
}
export function passMessage(best:number,previous:number){
  if(best>=previous||best<1)return ''
  const title=leagueTitles.find(t=>t.rank===best)?.name
  const win=best===1?'YOU ARE THE AIRPORT BILLIONAIRE!':title
  const next=best>1?'Next · '+rivals[best-2].name:'Keep growing!'
  return [win,'You passed '+rivals[best-1].name+'!','World rank #'+best,next].filter(Boolean).join('\n')
}
