import {built,gateIds} from './infrastructure'
import {logCash,manifest,type Tail} from './fleet'
import {roomCount,type Facility} from './concourse'
import type {Airport} from './airport'

export type MissionTier = 'Beginner' | 'Intermediate' | 'Advanced'
export type MissionAction = 'Crown' | 'Gates' | 'Runways' | 'Terminals' | 'cargo' | 'concourse' | 'terminal' | 'dealership' | 'fleet' | 'routes' | 'staff' | 'expansion' | 'operations'

export interface MissionDef {
  id: string
  tier: MissionTier
  title: string
  description: string
  target: number
  reward: number
  action: MissionAction
  value: (s: Airport) => number
}

const hasRoom=(s:Airport,kind:Facility)=>Number(roomCount(s,kind)+(s.infrastructure.terminalC?roomCount(s.infrastructure.terminalC,kind):0)+(s.infrastructure.terminalB?roomCount(s.infrastructure.terminalB,kind):0)>0)
function project(id:string,title:string,description:string,action:MissionAction,reward:number,value:(s:Airport)=>number):MissionDef{
  return {id:'p2_'+id,title,description,action,reward,value,tier:'Intermediate',target:1}
}
function hubGoal(id:string,title:string,description:string,action:MissionAction,reward:number,value:(s:Airport)=>number,target=1):MissionDef{
  return {id:'p3_'+id,title,description,action,reward,value,tier:'Advanced',target}
}
const standCount=(s:Airport)=>gateIds.filter(g=>built(s,g)).length
const projects=[
  project('screen','Express departures','Install a security checkpoint','concourse',650,s=>hasRoom(s,'security')),
  project('quality','Full service','Complete a flight with five distinct local facility types','operations',1000,s=>Number(s.reputation.history.some(h=>h.serviceTypes>=5))),
  project('dining','Dinner service','Open an apron restaurant','concourse',800,s=>hasRoom(s,'restaurant')),
  project('premium','Premium hospitality','Open a premium lounge','concourse',1200,s=>hasRoom(s,'premium')),
  project('roster','Harbor shift','Assign a paid specialist to Terminal B','staff',750,s=>Number(Object.values(s.harborStaff??{}).some(n=>n>0))),
  project('service','Beyond Seabrook','Complete a flight on one of the six new routes','routes',950,s=>Number(['pine','harbor','meadow','ironwood','emerald','northern'].some(r=>Object.hasOwn(s.book.byRoute,r)))),
  project('repair','Back in service','Improve airport reputation on a flight by a repaired aircraft','fleet',900,s=>Number(s.missions.recovered===true)),
  project('domestic','Domestic certificate','Earn Domestic Airport certification','expansion',1000,s=>Number((s.tier??1)>=2)),
  project('national','National certificate','Earn National Aviation Hub certification','expansion',2000,s=>Number((s.tier??1)>=3)),
  project('district','Two concourses','Fit out four bays in each terminal','expansion',1500,s=>Number(roomCount(s)>=4&&!!s.infrastructure.terminalB&&roomCount(s.infrastructure.terminalB)>=4)),
  hubGoal('strip','Sound Bank','Open the parallel runway','Runways',5000,s=>Number(!!s.infrastructure.sound)),
  hubGoal('parallel','In tandem','Run simultaneous movements on both runways','fleet',2500,s=>Number(!!s.infrastructure.traffic?.parallel)),
  hubGoal('crown','The third hall','Build Crown Terminal C','Terminals',3500,s=>Number(!!s.infrastructure.terminalC)),
  hubGoal('eight','Apron network','Open eight gates','Gates',3500,standCount,8),
  hubGoal('border','Passport control','Install Crown immigration desks','Crown',2000,s=>hasRoom(s,'immigration')),
  hubGoal('intl','Across the sea','Earn International Airport certification','expansion',6000,s=>Number((s.tier??1)>=4)),
  hubGoal('first','First crossing','Complete an international flight','routes',4000,s=>s.internationalFlights??0),
  hubGoal('boutique','Travel retail','Open a duty-free boutique','Crown',2500,s=>hasRoom(s,'duty')),
  hubGoal('titan','Heavy lift','Buy a Titan Freighter','dealership',7000,s=>Number(s.fleet.some(a=>a.model==='titan'))),
  hubGoal('shipment','Special delivery','Dispatch a loaded Titan and complete its first delivery','cargo',4500,s=>s.cargo?.deliveries??0),
  hubGoal('shop','Engineering base','Build the maintenance hangar','cargo',3000,s=>Number(!!s.cargo?.hangar)),
  hubGoal('twelve','Full apron','Open all twelve gates','Gates',5000,standCount,12),
  hubGoal('global','Global operator','Earn Global Mega Airport certification','expansion',10000,s=>Number(s.tier===5))
]
export function recordProjects(s:Airport){
  for(const p of projects)if(!s.missions.ready?.includes(p.id)&&p.value(s)>=p.target)(s.missions.ready??=[]).push(p.id)
}
export function missionValue(s:Airport,m:MissionDef){return s.missions.ready?.includes(m.id)?m.target:m.value(s)}
export const MISSIONS: readonly MissionDef[] = [
  {id:'b_departures',tier:'Beginner',title:'Regional cadence',description:'Complete 3 departures',target:3,reward:400,action:'operations',value:s=>s.flights},
  {id:'b_passengers',tier:'Beginner',title:'Century travelers',description:'Serve 100 passengers',target:100,reward:500,action:'concourse',value:s=>s.delivered},
  {id:'b_cafe',tier:'Beginner',title:'Terminal hospitality',description:'Operate a Harbor café',target:1,reward:450,action:'concourse',value:s=>roomCount(s,'cafe')},
  {id:'b_terminal',tier:'Beginner',title:'Double capacity',description:'Upgrade terminal to Level 2',target:1,reward:600,action:'terminal',value:s=>s.level===2?1:0},
  {id:'b_staff',tier:'Beginner',title:'Specialist hire',description:'Recruit your first specialist',target:1,reward:350,action:'staff',value:s=>Object.values(s.staff).reduce((a,b)=>a+b,0)},
  {id:'i_two_active',tier:'Intermediate',title:'Dual gate schedule',description:'Assign 2 aircraft to gates',target:2,reward:1200,action:'fleet',value:s=>s.fleet.filter(a=>a.gate!==null).length},
  {id:'i_falcon',tier:'Intermediate',title:'Turboprop upgrade',description:'Purchase a Coastal Falcon',target:1,reward:1500,action:'dealership',value:s=>s.fleet.some(a=>a.model==='falcon')?1:0},
  {id:'i_routes',tier:'Intermediate',title:'Network builder',description:'Unlock 3 flight destinations',target:3,reward:1400,action:'routes',value:s=>s.unlocked.length},
  {id:'i_profit',tier:'Intermediate',title:'Positive cashflow',description:'Reach $10,000 operating profit',target:10000,reward:1600,action:'fleet',value:s=>Math.max(0,s.book.revenue-s.book.expenses)},
  {id:'i_pier',tier:'Intermediate',title:'Pier development',description:'Open the East pier',target:1,reward:1800,action:'concourse',value:s=>s.pier?1:0},
  {id:'a_east',tier:'Advanced',title:'Coastal reclamation',description:'Reclaim the East apron',target:1,reward:2500,action:'expansion',value:s=>s.infrastructure.east?1:0},
  {id:'a_stand',tier:'Advanced',title:'East apron stand',description:'Build Stand A2 or A3',target:1,reward:2800,action:'expansion',value:s=>built(s,'A2')||built(s,'A3')?1:0},
  {id:'a_four_active',tier:'Advanced',title:'Four-gate hub',description:'Assign 4 aircraft to gates',target:4,reward:4000,action:'fleet',value:s=>s.fleet.filter(a=>a.gate!==null).length},
  {id:'a_pax',tier:'Advanced',title:'Thousand flyers',description:'Serve 1,000 passengers',target:1000,reward:3500,action:'routes',value:s=>s.delivered},
  {id:'a_profit',tier:'Advanced',title:'Aviation magnate',description:'Reach $100,000 operating profit',target:100000,reward:6000,action:'dealership',value:s=>Math.max(0,s.book.revenue-s.book.expenses)},
  ...projects
]

export interface ContractDef {
  id: string
  title: string
  description: string
  target: number
  reward: number
  matches: (a: Tail) => number
}

export const CONTRACTS: readonly ContractDef[] = [
  {id:'shuttle_greenfield',title:'Regional Shuttle',description:'Complete 3 flights to Greenfield',target:3,reward:550,matches:a=>a.route==='greenfield'?1:0},
  {id:'charter_pax',title:'Business Charter',description:'Carry 96 passengers on completed flights',target:96,reward:750,matches:a=>manifest(a)},
  {id:'tourism_coast',title:'Coastal Tourism',description:'Complete 2 flights to Lakeside or Silver Coast',target:2,reward:1100,matches:a=>(a.route==='lakeside'||a.route==='coast')?1:0},
  {id:'efficient_op',title:'Efficient Operator',description:'Complete 3 flights with >=80% aircraft condition',target:3,reward:900,matches:a=>a.condition>=80?1:0}
]

export interface MissionState {
  ready?:string[];recovered?:boolean
  claimed: string[]
  activeContract: {id: string; progress: number} | null
  completedContracts: string[]
}

export function freshMissions(): MissionState {
  return {claimed:[],activeContract:null,completedContracts:[]}
}

export function claimMission(s:Airport,id:string): boolean {
  const def=MISSIONS.find(m=>m.id===id)
  if(!def||s.missions.claimed.includes(id)||missionValue(s,def)<def.target)return false
  s.missions.claimed.push(id)
  logCash(s,`Mission · ${def.title}`,def.reward)
  return true
}

export function acceptContract(s:Airport,id:string): boolean {
  const def=CONTRACTS.find(c=>c.id===id)
  if(!def||s.missions.activeContract||s.missions.completedContracts.includes(id))return false
  s.missions.activeContract={id,progress:0}
  return true
}

export function withdrawContract(s:Airport,id:string){
  if(s.missions.activeContract?.id!==id)return false
  s.missions.activeContract=null
  return true
}

export function recordContractFlight(s:Airport,a:Tail): number {
  const active=s.missions.activeContract
  if(!active)return 0
  const def=CONTRACTS.find(c=>c.id===active.id)
  if(!def)return 0
  const gain=def.matches(a)
  if(gain<=0)return 0
  active.progress=Math.min(def.target,active.progress+gain)
  if(active.progress>=def.target){
    s.missions.completedContracts.push(def.id)
    s.missions.activeContract=null
    logCash(s,`Contract · ${def.title}`,def.reward)
    return def.reward
  }
  return 0
}

export function nextMission(s:Airport): MissionDef | undefined {
  let first:MissionDef|undefined
  for(const m of MISSIONS){
    if(s.missions.claimed.includes(m.id))continue
    first??=m
    if(s.missions.ready?.includes(m.id)||(!projects.includes(m)&&m.value(s)>=m.target))return m
  }
  return first
}

export function validMissions(value:unknown): value is MissionState {
  if(!value||typeof value!=='object')return false
  const m=value as MissionState
  if(m.recovered!==undefined&&typeof m.recovered!=='boolean')return false
  if(m.ready!==undefined&&(!Array.isArray(m.ready)||m.ready.length!==new Set(m.ready).size||!m.ready.every(id=>projects.some(p=>p.id===id))))return false
  if(!Array.isArray(m.claimed)||!m.claimed.every(id=>MISSIONS.some(d=>d.id===id)))return false
  if(new Set(m.claimed).size!==m.claimed.length)return false
  if(!Array.isArray(m.completedContracts)||!m.completedContracts.every(id=>CONTRACTS.some(c=>c.id===id)))return false
  if(new Set(m.completedContracts).size!==m.completedContracts.length)return false
  if(m.activeContract!==null){
    const c=m.activeContract
    if(!c||typeof c!=='object')return false
    const def=CONTRACTS.find(d=>d.id===c.id)
    if(!def||m.completedContracts.includes(c.id)||!Number.isInteger(c.progress)||c.progress<0||c.progress>=def.target)return false
  }
  return true
}
