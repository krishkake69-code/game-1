import {built} from './infrastructure'
import {logCash,manifest,type Tail} from './fleet'
import {roomCount} from './concourse'
import type {Airport} from './airport'

export type MissionTier = 'Beginner' | 'Intermediate' | 'Advanced'
export type MissionAction = 'concourse' | 'terminal' | 'dealership' | 'fleet' | 'routes' | 'staff' | 'expansion' | 'operations'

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
  {id:'a_profit',tier:'Advanced',title:'Aviation magnate',description:'Reach $100,000 operating profit',target:100000,reward:6000,action:'dealership',value:s=>Math.max(0,s.book.revenue-s.book.expenses)}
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
  claimed: string[]
  activeContract: {id: string; progress: number} | null
  completedContracts: string[]
}

export function freshMissions(): MissionState {
  return {claimed:[],activeContract:null,completedContracts:[]}
}

export function claimMission(s:Airport,id:string): boolean {
  const def=MISSIONS.find(m=>m.id===id)
  if(!def||s.missions.claimed.includes(id)||def.value(s)<def.target)return false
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
  return MISSIONS.find(m=>!s.missions.claimed.includes(m.id))
}

export function validMissions(value:unknown): value is MissionState {
  if(!value||typeof value!=='object')return false
  const m=value as MissionState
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
