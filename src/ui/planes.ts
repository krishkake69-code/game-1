import {visitStatus} from '../simulation/visits'
import type {Airport} from '../simulation/airport'
import {atGate,compatible,dispatch,gateGrade,models,purchase,routes,type Gate,type Model,type Route,type Tail} from '../simulation/fleet'
import {clock,gateIds,runwayLevel} from '../simulation/infrastructure'
import {borderGate} from '../simulation/international'

export function planeStatus(s:Airport,a:Tail){
  const phase=a.gate?clock(s,a.gate).phase:'DEPARTED'
  if(a.visit)return visitStatus(a)
  if(a.shop)return phase==='DEPARTED'?'Servicing':'Service booked'
  if(a.condition<50)return 'Needs service'
  if(!a.gate)return 'In hangar'
  if(phase==='DEPARTED')return a.grounded?'Grounded':s.suspended.includes(a.route)?'Route paused':'Ready'
  return phase==='BOARDING'?'Boarding':phase==='APPROACH'||phase==='TAKEOFF'?'Flying':'At airport'
}
export interface FlightPlan{gate:Gate;route:Route}
export function choices(s:Airport,m:Model,preferred?:Gate){
  const plans:FlightPlan[]=[]
  const p=models[m]
  if(m==='titan'||runwayLevel(s)<p.grade)return plans
  for(const gate of gateIds){
    if(atGate(s,gate)||gateGrade(s,gate)<p.grade)continue
    for(const route of s.unlocked){
      if(!s.suspended.includes(route)&&compatible(m,route)&&borderGate(s,gate,route))plans.push({gate,route})
    }
  }
  const load=(r:Route)=>Math.min(p.seats,routes[r].demand)
  return plans.sort((a,b)=>Number(b.gate===preferred)-Number(a.gate===preferred)||load(b.route)-load(a.route))
}
// Recheck the selected pair before paying. No fallback to a different gate or destination.
export function confirmPlan(s:Airport,m:Model,id:number,buy:boolean,plan?:FlightPlan){
  if(plan&&!choices(s,m).some(p=>p.gate===plan.gate&&p.route===plan.route))return false
  if(buy){
    if(!purchase(s,m,id))return false
    if(!plan)return true
  }else if(!plan||!s.fleet.some(a=>a.id===id&&a.model===m&&!a.gate&&!a.shop))return false
  return dispatch(s,id,plan.gate,plan.route)
}
