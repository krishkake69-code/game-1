import {workSite} from '../config/sites'
import {blocked,jobAt} from '../simulation/building'
import {bay,visitStatus} from '../simulation/visits'
import {choices} from './planes'
import type {Airport} from '../simulation/airport'
import {atGate,manifest,models,repairCost,routes,routeRequirement,compatible,type Route,type Tail} from '../simulation/fleet'
import {built,clock,gateIds,runwayLevel,stands,type Gate} from '../simulation/infrastructure'
import {catalog,goals,overhead,upgradePrice} from '../simulation/concourse'
import {hall,type Terminal} from '../simulation/terminals'
import {nextMission,missionValue} from '../simulation/missions'
import {preview,projectPoint} from './projects'
import {dollars,shortfall} from './cards'

export interface Action {
  key:string; label:string; icon:string; x:number; z:number
  cost?:number; gate?:Gate; tail?:number; room?:{terminal:Terminal;slot:number}
}
export function serviceAtGate(s:Airport,a:Tail){
  if(!a.gate||a.visit||a.shop||a.condition>=50)return false
  const phase=clock(s,a.gate).phase
  return phase==='PARKED'||phase==='DISEMBARKING'||phase==='SERVICING'||phase==='BOARDING'
}
export function caption(a:Action,cash:number){
  return a.cost===undefined?'':shortfall(cash,a.cost)||dollars(a.cost)
}

// Pure suggestions, never authority to spend. Reuse the actual project locks and receipts.
export function worldActions(s:Airport):Action[]{
  const list:Action[]=[]
  const visiting=s.fleet.find(a=>a.visit&&a.visit.stage!=='queue')
  if(visiting?.gate){
    list.push({key:visiting.visit!.stage==='ready'?'return':'visit',tail:visiting.id,gate:visiting.gate,
      label:visiting.visit!.stage==='cleared'&&s.suspended.includes(visiting.route)?'Resume route':visitStatus(visiting),icon:'wrench',x:bay.x,z:bay.z})
  }
  for(const a of s.fleet){
    if(serviceAtGate(s,a)){
      const g=a.gate!
      list.push({key:'repair',tail:a.id,gate:g,label:'Service plane',icon:'wrench',cost:repairCost(a),x:stands[g].x,z:stands[g].z})
      break
    }
  }
  // A plane needing the player's decision outranks a passive tow status.
  if(list[0]?.key==='visit'&&list[1]?.key==='repair')list.reverse()
  for(const j of s.construction??[]){
    if(list.length===3)break
    const point=workSite(s,j.id)
    if(point)list.push({key:'building-'+j.id,label:(blocked(s,j.id)?'Waiting · ':'Building · ')+Math.ceil(j.left/10)+'s',icon:'hammer',...point})
  }
  const ob=s.onboarding
  if(!ob.done||ob.pending.length){
    // Match the existing guide step, never compete with it for the next action.
    if(!list.length&&!ob.done){
      if(ob.step===3&&!s.rooms[0])list.push({key:'firstRoom',label:'Add check-in',cost:catalog.kiosk.cost,icon:'hammer',x:-8,z:-28.25})
      if(ob.step===4&&s.level===1)list.push({key:'hall',label:'Upgrade Terminal A',cost:preview(s,'hall').price,icon:'terminal',x:-4,z:-10})
      if(ob.step===5&&s.flights&&!s.secondGate)list.push({key:'build-B2',label:'Gate + plane',icon:'hammer',cost:preview(s,'build-B2').price,...projectPoint('build-B2')!})
    }
    return list
  }
  if(!s.flights&&ob.skipped)return list
  const ready=s.fleet.find(a=>a.grounded&&a.gate&&!a.visit&&!a.shop&&clock(s,a.gate).phase==='DEPARTED'&&!s.suspended.includes(a.route))
  if(ready?.gate)list.push({key:'resume',label:'Resume flying',icon:'airliner',gate:ready.gate,x:stands[ready.gate].x,z:stands[ready.gate].z})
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
    const bigger=busy&&s.cash>=models.falcon.price&&choices(s,'falcon',free).some(p=>p.gate===free)
    if(idle||s.fleet.length<(s.secondGate?16:15)&&choices(s,'sparrow',free).some(p=>p.gate===free))list.push({key:idle?'assign':bigger?'falcon':'shop',tail:idle?.id,gate:free,label:idle?'Start flights':bigger?models.falcon.seats+'-seat Falcon':'Buy plane',icon:'airliner',
      x:stands[free].x,z:stands[free].z,cost:idle?undefined:bigger?models.falcon.price:models.sparrow.price})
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
    if(slot<0||jobAt(s,'bay-'+terminal+'-'+slot))continue
    const r=h.rooms[slot]!
    list.push({key:'facility',label:'Upgrade '+catalog[r.kind].name,room:{terminal,slot},icon:'upgrade',cost:upgradePrice(r),
      ...projectPoint('upgrade-'+terminal+'-'+slot)!})
    break
  }
  if(s.secondGate&&list.length<3){
    const route=(Object.keys(routes) as Route[]).find(r=>!s.unlocked.includes(r)&&!routeRequirement(s,r)&&s.fleet.some(a=>a.model!=='titan'&&compatible(a.model,r)))
    if(route)list.push({key:'route-'+route,label:'Route to '+routes[route].name,icon:'plane',cost:routes[route].price,x:-14,z:-4})
  }
  if(!list.length&&s.flights&&s.tier!==5)list.push({key:'levels',label:'Next airport level',icon:'star',x:-4,z:-10})
  return list
}
