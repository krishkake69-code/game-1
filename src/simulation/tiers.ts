import {borderReady,heavyCrown} from './international'
import type {Airport} from './airport'
import {built,gateIds,runwayLevel} from './infrastructure'
export const tiers=[
  {name:'Regional Airfield',rep:0,flights:0,gates:1,terminals:1,runway:1,serviceBonus:0,future:''},
  {name:'Domestic Airport',rep:25,flights:30,gates:2,terminals:1,runway:2,serviceBonus:1,future:''},
  {name:'National Aviation Hub',rep:45,flights:85,gates:4,terminals:2,runway:2,serviceBonus:2,future:''},
  {name:'International Airport',rep:70,flights:100,gates:8,terminals:3,runway:3,serviceBonus:3,future:'Crown immigration and heavy stand'},
  {name:'Global Mega Airport',rep:90,flights:250,gates:12,terminals:3,runway:3,serviceBonus:4,future:'international service and cargo operations'}
] as const
export function tierRequirements(s:Airport,index:number){
  const d=tiers[index]
  if(!d)return []
  return [
    {label:'Reputation',value:s.reputation.score,target:d.rep,action:'operations'},
    {label:'Departures',value:s.flights,target:d.flights,action:'fleet'},
    {label:'Operational gates',value:gateIds.filter(g=>built(s,g)).length,target:d.gates,action:'Gates'},
    {label:'Terminals',value:1+Number(!!s.infrastructure.terminalB)+Number(!!s.infrastructure.terminalC),target:d.terminals,action:'Terminals'},
    ...(index===4?[
      {label:'Heavy Sound runway',value:Number(s.infrastructure.sound===3),target:1,action:'Runways'},
      {label:'Warehouse',value:Number(!!s.cargo?.warehouse),target:1,action:'cargo'},
      {label:'Maintenance hangar',value:Number(!!s.cargo?.hangar),target:1,action:'cargo'},
      {label:'Cargo deliveries',value:s.cargo?.deliveries??0,target:1,action:'cargo'},
      {label:'International flights',value:s.internationalFlights??0,target:1,action:'routes'}
    ]:[]),
    ...(index===3?[
      {label:'Parallel runway',value:Number(!!s.infrastructure.sound),target:1,action:'Runways'},
      {label:'Heavy Crown gate',value:Number(heavyCrown(s)),target:1,action:'Gates'},
      {label:'Immigration desks',value:Number(borderReady(s)),target:1,action:'Terminals'}
    ]:[]),
    {label:'Runway grade',value:runwayLevel(s),target:d.runway,action:'Runways'}
  ].filter(row=>row.target>0)
}
export function advanceTier(s:Airport){
  let level=s.tier??1
  while(level<tiers.length&&tierRequirements(s,level).every(r=>r.value>=r.target))level++
  s.tier=level
}
