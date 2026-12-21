import {choices} from './planes'
import type {Airport} from '../simulation/airport'
import {atGate,manifest,models,repairCost,routes,type Tail} from '../simulation/fleet'
import {built,clock,gateIds,runwayLevel,stands,type Gate} from '../simulation/infrastructure'
import {catalog,goals,overhead,upgradePrice} from '../simulation/concourse'
import {hall,terminals,type Terminal} from '../simulation/terminals'
import {nextMission,missionValue} from '../simulation/missions'
import {preview,projectPoint} from './projects'
import {dollars,shortfall} from './cards'

export interface Action {
  key:string; label:string; icon:string; x:number; z:number
  cost?:number; gate?:Gate; tail?:number; room?:{terminal:Terminal;slot:number}
}
export function serviceAtGate(s:Airport,a:Tail){
  if(!a.gate||a.shop||a.condition>=50)return false
  const phase=clock(s,a.gate).phase
  return phase==='PARKED'||phase==='DISEMBARKING'||phase==='SERVICING'||phase==='BOARDING'
}
export function caption(a:Action,cash:number){
  return a.cost===undefined?'':shortfall(cash,a.cost)||dollars(a.cost)
}

// Pure suggestions, never authority to spend. Reuse the actual project locks and receipts.
export function worldActions(s:Airport):Action[]{
  const list:Action[]=[]
  for(const a of s.fleet){
    if(serviceAtGate(s,a)){
      const g=a.gate!
      list.push({key:'repair',tail:a.id,gate:g,label:'Service plane',icon:'wrench',cost:repairCost(a),x:stands[g].x,z:stands[g].z})
      break
    }
  }
  const ob=s.onboarding
  if(!ob.done||ob.pending.length||(!s.flights&&ob.skipped))return list
  const i=s.infrastructure,traffic=i.traffic
  const gates=gateIds.filter(g=>built(s,g)),free=gates.find(g=>!atGate(s,g))
  const busy=s.fleet.some(a=>a.gate&&!a.grounded&&!a.shop&&a.model!=='titan'&&!s.suspended.includes(a.route)&&
    (manifest(a)>=models[a.model].seats*.85||routes[a.route].demand>models[a.model].seats))
  const highUse=!!traffic&&traffic.age>300&&traffic.main/traffic.age>.65
  const demand=s.flights>0&&(busy||highUse||s.delivered>=100*gates.length)
  const project=(key:string,label:string)=>{
    const p=preview(s,key),point=projectPoint(key)
    if(!point||p.complete||p.next||p.reason&&!p.reason.startsWith('Need $'))return
    list.push({key,label,icon:p.art==='runway'?'landing':p.art==='terminal'?'terminal':'hammer',cost:p.price,...point})
  }
  if(free){
    const idle=s.fleet.find(a=>!a.gate&&!a.shop&&a.model!=='titan'&&choices(s,a.model,free).some(p=>p.gate===free))
    if(idle||choices(s,'sparrow',free).some(p=>p.gate===free))list.push({key:idle?'assign':'shop',tail:idle?.id,gate:free,label:idle?'Start flights':'Buy plane',icon:'airliner',
      x:stands[free].x,z:stands[free].z,cost:idle?undefined:models.sparrow.price})
  }
  if(demand&&!s.secondGate)project('build-B2','Build gate B2')
  if(s.level===1)project('hall','Upgrade Terminal A')
  if(demand&&!free&&s.level===2&&s.secondGate){
    const next=gateIds.find(g=>!built(s,g)&&!preview(s,'build-'+g).next)
    if(next)project('build-'+next,'Build gate '+next)
    else if(!i.east)project('build-east','Expand island')
    else if(!i.harbor)project('harbor-land','Expand harbor')
    else if(!i.terminalB)project('harbor-terminal','Add Terminal B')
    else if(!i.bank)project('sound-bank','Expand land')
    else if(!i.sound)project('sound-pave','Add runway')
    else if(!i.crown)project('crown-crown','Expand Crown')
    else if(!i.terminalC)project('crown-terminal','Add Terminal C')
    else if(!i.logistics)project('crown-logistics','Expand cargo area')
  }
  if((s.secondGate||highUse)&&!i.runwayOrder&&(runwayLevel(s)===1||(s.tier??1)>=3))
    project('runway','Upgrade runway')
  if(i.sound===2&&runwayLevel(s)===3&&!i.soundOrder)project('sound-heavy','Upgrade runway 2')
  if(i.terminalB&&highUse)project('harbor-hall','Upgrade Terminal B')
  if(i.terminalC&&highUse)project('crown-hall','Upgrade Terminal C')
  const grant=goals[s.grants],m=nextMission(s)
  const reward=grant&&grant.value(s)>=grant.target?grant.reward:m&&missionValue(s,m)>=m.target?m.reward:0
  if(reward)list.push({key:'goals',label:'Claim '+dollars(reward),icon:'trophy',x:-6,z:-10})
  for(const terminal of ['A','B','C'] as const){
    const h=hall(s,terminal)
    if(!h)continue
    const slot=h.rooms.findIndex(r=>r&&overhead(r.kind)&&r.kind!=='restroom'&&(r.level??1)<3)
    if(slot<0)continue
    const r=h.rooms[slot]!
    list.push({key:'facility',label:'Upgrade '+catalog[r.kind].name,room:{terminal,slot},icon:'upgrade',cost:upgradePrice(r),
      x:terminals[terminal].offset-8+6*Math.floor(slot/2),z:-28.25+6.5*(slot%2)})
    break
  }
  if(!list.length&&s.flights&&s.tier!==5)list.push({key:'levels',label:'Next airport level',icon:'star',x:-4,z:-10})
  return list
}
