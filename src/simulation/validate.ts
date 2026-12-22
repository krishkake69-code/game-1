import {jobs,freightRoute} from './logistics'
import {international,borderGate} from './international'
import {built,clock,gateIds} from './infrastructure'
import type {Airport} from './airport'
import {manifest,compatible,gateGrade,models,roles,routes,type Staff,type Receipt} from './fleet'
const nat=(v:number)=>Number.isSafeInteger(v)&&v>=0
const staff=(v:Staff)=>!!v&&Object.keys(roles).every(k=>nat(v[k as keyof Staff])&&v[k as keyof Staff]<=3)
function receipt(r:Receipt){
  if(!r||!Object.hasOwn(routes,r.route)||!nat(r.tail)||!nat(r.pax)||r.pax>320)return false
  if(r.freight!==undefined||r.tonnes!==undefined){
    if(!freightRoute(r.route)||r.pax!==0||r.freight!==jobs[r.route].payment||r.tonnes!==jobs[r.route].tonnes||r.revenue!==r.freight)return false
  }
  const income=[r.freight??0,r.tickets,r.service,r.commercial,r.cafe,r.lounge,r.dining??0,r.premium??0,r.duty??0],cost=[r.fuel,r.maintenance,r.wages,r.operations,r.fees]
  return income.every(nat)&&cost.every(nat)&&r.revenue===income.reduce((a,b)=>a+b,0)&&r.expenses===cost.reduce((a,b)=>a+b,0)&&r.net===r.revenue-r.expenses
}
export function validAirline(s:Airport){
  if(!nat(s.elapsed)||!nat(s.delivered)||!nat(s.nextId)||!staff(s.staff)||!Array.isArray(s.unlocked)||!s.unlocked.includes('greenfield')||
    !Array.isArray(s.suspended)||!s.suspended.every(r=>s.unlocked.includes(r))||!s.unlocked.every(r=>Object.hasOwn(routes,r))||!Array.isArray(s.fleet)||s.fleet.length>16||!s.book)return false
  if(s.harborStaff!==undefined&&(!s.infrastructure.terminalB||!s.harborStaff||typeof s.harborStaff!=='object'||Array.isArray(s.harborStaff)||!Object.entries(s.harborStaff).every(([k,v])=>['checkin','baggage','ground'].includes(k)&&nat(v)&&v<=s.staff[k as keyof Staff])))return false
  if(s.crownStaff!==undefined&&(!s.infrastructure.terminalC||!s.crownStaff||typeof s.crownStaff!=='object'||Array.isArray(s.crownStaff)||
    !Object.entries(s.crownStaff).every(([k,v])=>['checkin','baggage','ground'].includes(k)&&nat(v)&&v+(s.harborStaff?.[k as 'checkin'|'ground'|'baggage']??0)<=s.staff[k as keyof Staff])))return false
  if(s.internationalFlights!==undefined&&(!nat(s.internationalFlights)||s.internationalFlights>s.flights))return false
  if((s.tier??1)<4&&s.unlocked.some(international))return false
  const ids=new Set<number>(),gates=new Set<string>()
  for(const a of s.fleet){
    if(!a||!nat(a.id)||a.id<1||ids.has(a.id)||a.id>=s.nextId||!Object.hasOwn(models,a.model)||!s.unlocked.includes(a.route)||
      !compatible(a.model,a.route)||!nat(a.condition)||a.condition>100||!nat(a.shop)||a.shop>900||!nat(a.flights)||!nat(a.cycle)||(a.cycle!==a.flights&&a.cycle!==a.flights+1)||
      !Number.isSafeInteger(a.profit)||!staff(a.crew)||typeof a.grounded!=='boolean'||![1,2].includes(a.interval))return false
    if(a.demandPct!==undefined&&(!nat(a.demandPct)||a.demandPct<97||a.demandPct>112))return false
    if([a.holdTicks,a.processingTicks,a.arrivalHold].some(n=>n!==undefined&&!nat(n)))return false
    if(a.screening!==undefined&&(!nat(a.screening)||a.screening>3200))return false
    if(a.repairedAt!==undefined&&(!nat(a.repairedAt)||a.repairedAt>100))return false
    const q=a.clearance
    if(q!==undefined&&(!q||!a.gate||!gateIds.includes(a.gate)||!built(s,a.gate)||!['BOARDING','PUSHBACK','TAXI_TO_RUNWAY','TAKEOFF'].includes(clock(s,a.gate)?.phase)||!international(a.route)||!a.gate||![q.admitted,q.screened,q.checked].every(nat)||
      q.admitted>q.screened||q.screened>q.checked||q.checked>manifest(a)*10))return false
    ids.add(a.id)
    if(a.gate!==null){
      if(!gateIds.includes(a.gate)||gates.has(a.gate)||(s.infrastructure.runway??3)<models[a.model].grade||gateGrade(s,a.gate)<models[a.model].grade)return false
      if(!borderGate(s,a.gate,a.route))return false
      if(international(a.route)&&['PUSHBACK','TAXI_TO_RUNWAY','TAKEOFF'].includes(clock(s,a.gate)?.phase)&&q?.admitted!==manifest(a)*10)return false
      gates.add(a.gate)
    }else if(!a.grounded)return false
  }
  const b=s.book
  return ids.has(1)&&gateIds.every(g=>!built(s,g)||gates.has(g)||clock(s,g)?.phase==='DEPARTED')&&
    nat(b.revenue)&&nat(b.expenses)&&!!b.byRoute&&typeof b.byRoute==='object'&&!Array.isArray(b.byRoute)&&
    Object.entries(b.byRoute).every(([r,v])=>Object.hasOwn(routes,r)&&Number.isSafeInteger(v))&&
    Array.isArray(b.trend)&&b.trend.length<=12&&b.trend.every(point=>point&&Object.hasOwn(routes,point.route)&&Number.isSafeInteger(point.net))&&
    Array.isArray(b.recent)&&b.recent.length<=40&&b.recent.every(e=>e&&nat(e.at)&&typeof e.label==='string'&&Number.isSafeInteger(e.amount)&&(!('receipt' in e)||!!e.receipt&&receipt(e.receipt)))
}
