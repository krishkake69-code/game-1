import {UPGRADE,type Airport} from '../simulation/airport'
import {GATE_COST} from '../simulation/concourse'
import {built,stands,plotRequirement,runwayLevel,parcelCost,harborProjects,crownWorks,crownRequirement,type Gate,type CrownProject} from '../simulation/infrastructure'
import {requirement,soundWorks,type Project} from '../simulation/traffic'
import {gateGrade} from '../simulation/fleet'
import {gateWorks} from '../simulation/stands'
import {runways,type RunwayLevel} from '../config/runway'
import {dollars,type Art} from './cards'
import {shortfall} from './cards'

// Read-only purchase previews. The existing construction commands still validate every sale.
export function preview(s:Airport,id:string){
  const i=s.infrastructure
  function item(art:Art,name:string,benefit:string,price:number,verb:string,needs='',next='',complete=false){
    const gap=complete||needs.startsWith('Paid')?'':shortfall(s.cash,price)
    return {id,art,name,benefit,price,verb,complete,next:complete?'':next,
      reason:complete?'':[needs,gap].filter(Boolean).join(' · ')}
  }
  if(id==='hall')return item('terminal','Terminal A',s.level===2?'Two lanes each way':'+2 arrivals and +2 boarding per second',UPGRADE,'Review upgrade','','',s.level===2)
  if(id==='build-B2')return item('gate','Gate B2','Includes a plane flying to Lakeside',GATE_COST,'Open B2',s.flights?'':'Finish your first flight',s.flights?'':'live',s.secondGate)
  if(id==='build-east'){
    const needs=[s.level===1?'Upgrade Terminal A':'',!s.secondGate?'Open gate B2':''].filter(Boolean)
    return item('island','East apron','Space for gates A2 and A3',parcelCost,'Expand island',needs.join(' + '),s.level===1?'hall':!s.secondGate?'build-B2':'',i.east)
  }
  if(id.startsWith('harbor-')){
    const p=id.slice(7) as keyof typeof harborProjects
    if(p==='land')return item('island','Harbor','Space for Terminal B and two gates',harborProjects.land,'Expand harbor',i.east?'':'Expand the east island first',i.east?'':'build-east',!!i.harbor)
    if(p==='terminal')return item('terminal','Terminal B','4 facility slots and separate passenger lines',harborProjects.terminal,'Build Terminal B',i.harbor?'':'Expand harbor',i.harbor?'':'harbor-land',!!i.terminalB)
    return item('terminal','Terminal B',i.terminalB?.level===2?'Two lanes each way':'+2 arrivals and +2 boarding per second',harborProjects.hall,'Expand B',i.terminalB?'':'Build Terminal B',i.terminalB?'':'harbor-terminal',i.terminalB?.level===2)
  }
  if(id==='runway'){
    const level=runwayLevel(s),plan=runways[Math.min(3,level+1) as RunwayLevel]
    return item('runway','Runway 09 / 27',level===3?'All plane sizes':plan.service,plan.price,'Extend',i.runwayOrder?'Paid · opens after traffic clears':'','',level===3)
  }
  if(id.startsWith('sound-')){
    const p=id.slice(6) as Project
    const next=!i.terminalB?'harbor-terminal':(s.tier??1)<3?'levels':p!=='bank'&&!i.bank?'sound-bank':p==='heavy'&&!i.sound?'sound-pave':p==='heavy'&&runwayLevel(s)<3?'runway':''
    const lock=requirement(s,p)
    return item(p==='bank'?'island':'runway',p==='bank'?'Sound Bank':'Runway 09R / 27L',
      {bank:'Space for a second runway',pave:'Two planes can move on separate paths',heavy:'Fits heavy planes like Atlas 400'}[p],soundWorks[p],
      {bank:'Expand Sound Bank',pave:'Build second runway',heavy:'Extend to heavy'}[p],
      lock==='Insufficient capital'?'':i.soundOrder&&p==='heavy'?'Paid · opens after traffic clears':lock.replace('National Aviation Hub','airport level 3').replace('Reclaim','Expand'),next,lock==='Already funded'&&!i.soundOrder)
  }
  if(id.startsWith('crown-')){
    const p=id.slice(6) as CrownProject,lock=crownRequirement(s,p)
    const next=!i.sound?(!i.bank?'sound-bank':'sound-pave'):p!=='crown'&&!i.crown?'crown-crown':p!=='terminal'&&p!=='crown'&&!i.terminalC?'crown-terminal':''
    return item(p==='crown'||p==='logistics'?'island':'terminal',{crown:'Crown island',terminal:'Terminal C',hall:'Terminal C',logistics:'Cargo district'}[p],
      {crown:'Space for Terminal C and gates B4, C1–C3',terminal:'4 facility slots and passport checks with immigration desks',hall:i.terminalC?.level===2?'Two lanes each way':'+2 arrivals and +2 boarding per second',logistics:'Space for gates C4–C5, cargo and repairs'}[p],
      crownWorks[p].cost,{crown:'Expand Crown',terminal:'Build Terminal C',hall:'Expand C',logistics:'Expand cargo area'}[p],
      lock==='Insufficient capital'?'':lock.replace('Reclaim Crown apron','Expand Crown'),next,lock==='Complete')
  }
  const g=id.split('-')[1] as Gate,st=stands[g],name='Gate '+g
  if(id.startsWith('improve-')){
    const grade=gateGrade(s,g),to=gateWorks[grade+1]
    return item('gate',name,to?gateWorks[grade].capacity+' → '+to.capacity+' seats':'Up to '+gateWorks[grade].capacity+' seats',to?.cost??0,'Upgrade','','',!to)
  }
  const lock=plotRequirement(s,g)
  const next=!i.east?'build-east':st.terminal==='B'&&!i.terminalB?'harbor-terminal':lock?st.parcel==='logistics'&&!i.logistics?'crown-logistics':!i.crown?'crown-crown':'crown-terminal':''
  const needs=next==='build-east'?'Expand the east island':next==='harbor-terminal'?'Build Terminal B':lock.replace('Reclaim Crown apron','Expand Crown').replace('Reclaim logistics district','Expand cargo area')
  return item('gate',name,'Room for one more plane at Terminal '+st.terminal,st.cost,'Build '+g,needs,next,built(s,g))
}
export type Preview=ReturnType<typeof preview>
export const priceLabel=(plan:Preview)=>plan.verb+' · '+dollars(plan.price)

// This path suggests an order only. It never gates a purchase or grants progress.
export function expansionPath(s:Airport){
  const i=s.infrastructure
  return [
    ['hall','Terminal A'],['build-B2','Gate B2'],['build-east','East island'],
    ['build-A2','Gate A2'],['runway','Runway'],['build-A3','Gate A3'],
    ['harbor-land','Harbor'],['harbor-terminal','Terminal B'],
    ['sound-bank','Sound Bank'],['sound-pave','Runway 2'],['crown-crown','Crown'],
    ['crown-terminal','Terminal C'],['crown-logistics','Cargo']
  ].map(([id,label])=>{
    const p=preview(s,id)
    return {id,label,done:id==='runway'?runwayLevel(s)>=2:p.complete,
      available:!p.reason&&!(id==='runway'&&i.runwayOrder)}
  })
}

export function jumpLabel(s:Airport,id:string){
  if(id==='live')return 'Watch flight'
  if(id==='levels')return 'See airport levels'
  if(id==='fleet')return 'Manage planes'
  if(id==='goals')return 'See rewards'
  const p=preview(s,id)
  return p.id==='hall'?'Upgrade Terminal A':p.verb
}

export function projectPoint(id:string){
  if(id.startsWith('build-')&&id!=='build-east'){
    const g=stands[id.slice(6) as Gate]
    return {x:g.x,z:g.z}
  }
  if(id==='hangar'||id==='warehouse')return {x:id==='hangar'?169:182,z:-31}
  if(id==='hall')return {x:-4,z:-10}
  if(id==='runway')return {x:16,z:5}
  if(id==='build-east')return {x:34,z:-10}
  if(id.startsWith('harbor-'))return {x:id==='harbor-land'?66:77,z:id==='harbor-land'?-12:-35}
  if(id.startsWith('sound-'))return {x:id==='sound-bank'?80:110,z:22}
  if(id.startsWith('crown-'))return {x:id==='crown-logistics'?174:id==='crown-crown'?104:141,z:id.startsWith('crown-t')||id==='crown-hall'?-34:-24}
}
