import type {Visit} from './visits'
import {jobs,cargoLock,cargoStand,freightRoute,type Cargo} from './logistics'
import {overseas} from '../config/overseas'
import {international,borderReady,borderGate,type Clearance} from './international'
import {layoutAt,site,terminalId,terminals,type Selection} from './terminals'
import {strips} from './traffic'
import {advanceTier,tiers} from './tiers'
import {observeDeparture} from './reputation'
import type {EventKind} from './events'
import {built,clock,runwayLevel,gateIds,stands,type Gate} from './infrastructure'
import type {Airport} from './airport'
import {capacity,overhead,roomCount} from './concourse'
import {recordContractFlight,recordProjects} from './missions'

export const models={
  sparrow:{name:'Regional Sparrow',price:8000,seats:24,range:800,burn:8,upkeep:80,grade:1,shape:'Commuter twin'},
  falcon:{name:'Coastal Falcon',price:19000,seats:48,range:1600,burn:11,upkeep:140,grade:1,shape:'High-wing turboprop'},
  skyline:{name:'Skyline 100',price:65000,seats:96,range:3600,burn:20,upkeep:340,grade:2,shape:'Rear-engine T-tail'},
  horizon:{name:'Horizon 200',price:180000,seats:180,range:7200,burn:36,upkeep:580,grade:2,shape:'Swept-wing twinjet'},
  atlas:{name:'Atlas 400',price:500000,seats:320,range:12000,burn:58,upkeep:940,grade:3,shape:'Double-deck four-engine'},
  titan:{name:'Titan Freighter',price:350000,seats:0,tonnes:60,range:8500,burn:46,upkeep:860,grade:3,shape:'High-wing cargo jet'}
} as const
export const routes={
  greenfield:{name:'Greenfield',km:200,demand:48,fare:65,fee:100,price:0,flights:0},
  lakeside:{name:'Lakeside',km:340,demand:64,fare:84,fee:150,price:1500,flights:1},
  coast:{name:'Silver Coast',km:1150,demand:112,fare:132,fee:280,price:3600,flights:3},
  metro:{name:'Metro City',km:2850,demand:160,fare:235,fee:600,price:11000,flights:7},
  aurora:{name:'Aurora Island',km:6100,demand:220,fare:395,fee:1200,price:28000,flights:14},
  meridian:{name:'Grand Meridian',km:9600,demand:340,fare:570,fee:2300,price:60000,flights:24},
  pine:{name:'Pine Valley',km:420,demand:32,fare:81,fee:105,price:1100,flights:1,tier:1,rep:20,runway:1},
  harbor:{name:'Harbor Point',km:680,demand:48,fare:89,fee:155,price:2100,flights:2,tier:1,rep:24,runway:1},
  meadow:{name:'Meadowfield',km:1050,demand:65,fare:119,fee:205,price:4300,flights:10,tier:2,rep:30,runway:2},
  ironwood:{name:'Ironwood City',km:1450,demand:90,fare:142,fee:340,price:7200,flights:15,tier:2,rep:38,runway:2},
  emerald:{name:'Emerald Coast',km:2200,demand:125,fare:183,fee:430,price:11500,flights:35,tier:3,rep:45,runway:2},
  northern:{name:'Northern Capital',km:3100,demand:175,fare:234,fee:620,price:17500,flights:48,tier:3,rep:52,runway:2},
  ...overseas
} as const
export type Model=keyof typeof models
export type Route=keyof typeof routes
export type {Gate} from './infrastructure'
export {clock} from './infrastructure'
export const roles={checkin:'Check-in agents',baggage:'Baggage handlers',engineer:'Maintenance engineers',ground:'Ground service crew'} as const
export type Role=keyof typeof roles
export type Staff=Record<Role,number>
export const baseStaff=():Staff=>({checkin:0,baggage:0,engineer:0,ground:0})
export interface Tail{
  visit?:Visit
  clearance?:Clearance
  id:number;model:Model;gate:Gate|null;route:Route;grounded:boolean;condition:number;shop:number
  repairedAt?:number;screening?:number;demandPct?:number;holdTicks?:number;arrivalHold?:number;processingTicks?:number
  event?:EventKind
  cycle:number;flights:number;profit:number;crew:Staff;interval:1|2
}
export interface Receipt{
  freight?:number;tonnes?:number;duty?:number
  dining?:number;premium?:number;tail:number;route:Route;pax:number;tickets:number;service:number;commercial:number;cafe:number;lounge:number
  fuel:number;maintenance:number;wages:number;operations:number;fees:number;revenue:number;expenses:number;net:number
}
export interface Entry{at:number;label:string;amount:number;receipt?:Receipt}
export interface Airline{
  cargo?:Cargo
  internationalFlights?:number
  crownStaff?:Partial<Omit<Staff,'engineer'>>
  harborStaff?:Partial<Omit<Staff,'engineer'>>
  fleet:Tail[];nextId:number;unlocked:Route[];suspended:Route[];staff:Staff;elapsed:number;delivered:number
  book:{revenue:number;expenses:number;trend:{route:Route;net:number}[];byRoute:Partial<Record<Route,number>>;recent:Entry[]}
}
export const localRoles=['checkin','baggage','ground'] as const
export function terminalCrew(s:Airport,id:Selection){
  const crew={...s.staff},local=terminalId(id)
  for(const role of localRoles){
    const b=s.harborStaff?.[role]??0,c=s.crownStaff?.[role]??0
    crew[role]=local==='B'?b:local==='C'?c:s.staff[role]-b-c
  }
  return crew
}
export function dispatchCrew(s:Airport,g:Gate){
  const crew=terminalCrew(s,site(g))
  // A transferred roster finishes any active rotation before serving another terminal.
  for(const role of localRoles){
    if(!crew[role])continue
    let a=0,b=0,c=0
    for(const t of s.fleet){
      if(!t.gate||site(t.gate)===site(g)||!active(s,t))continue
      const n=t.crew[role]
      if(site(t.gate)==='A')a=Math.max(a,n)
      else if(site(t.gate)==='B')b=Math.max(b,n)
      else c=Math.max(c,n)
    }
    crew[role]=Math.max(0,Math.min(crew[role],s.staff[role]-a-b-c))
  }
  return crew
}
export function allocate(s:Airport,role:typeof localRoles[number],count:number,expected:number,target:'B'|'C'='B'){
  const crown=target==='C',key=crown?'crownStaff':'harborStaff'
  if(!(crown?s.infrastructure.terminalC:s.infrastructure.terminalB)||!localRoles.includes(role)||!Number.isInteger(count)||count<0||
    count+(s[crown?'harborStaff':'crownStaff']?.[role]??0)>s.staff[role]||expected!==(s[key]?.[role]??0)||count===expected)return false
  ;(s[key]??={})[role]=count;return true
}
export function newTail(id:number,model:Model,gate:Gate|null,route:Route):Tail{
  return {id,model,gate,route,grounded:!gate,condition:100,shop:0,cycle:id===1?1:0,flights:0,profit:0,crew:baseStaff(),interval:1}
}
export function airline():Airline{
  return {fleet:[{...newTail(1,'sparrow','A1','greenfield'),demandPct:100}],nextId:2,unlocked:['greenfield'],suspended:[],staff:baseStaff(),elapsed:0,delivered:0,book:{revenue:0,expenses:0,trend:[],byRoute:{},recent:[]}}
}
export function atGate(s:Airport,g:Gate){for(const tail of s.fleet)if(tail.gate===g)return tail}
export function gateGrade(s:Airport,g:Gate){
  if(!built(s,g))return 0
  return Math.max(s.infrastructure.grades?.[g]??0,s.level===2&&g==='B2'&&s.pier?3:layoutAt(s,g).level)
}
export function compatible(m:Model,r:Route){return m==='titan'?freightRoute(r):(!international(r)||models[m].grade>=overseas[r].gate)&&routes[r].km<=models[m].range&&models[m].seats<=2*routes[r].demand}
export function manifest(a:Tail){return Math.min(models[a.model].seats,Math.floor(routes[a.route].demand*(a.event==='demand'?1.25:1)*(a.demandPct??100)/100))}
export function active(s:Airport,a:Tail){return a.gate!==null&&clock(s,a.gate).phase!=='DEPARTED'}
export function logCash(s:Airport,label:string,amount:number,receipt?:Receipt){
  s.cash+=amount
  s.book.recent.unshift({at:s.elapsed,label,amount,...(receipt?{receipt}:{})})
  if(s.book.recent.length>40)s.book.recent.pop()
}
function jobsCost(s:Airport,handling:number){return handling+350*(s.cargo?.warehouse??1)}
export function quote(s:Airport,a:Tail):Receipt{
  const model=models[a.model],route=routes[a.route],pax=manifest(a)
  const job=a.model==='titan'&&freightRoute(a.route)?jobs[a.route]:null
  const tickets=pax*(route.fare+(a.event==='charter'?12:0)),service=pax*(6+tiers[(s.tier??1)-1].serviceBonus),commercial=Math.floor(pax*4*(1+((a.demandPct??100)-100)/200))
  const spending=a.event==='market'?1.25:1
  const layout=layoutAt(s,a.gate)
  const duty=international(a.route)&&site(a.gate)==='C'?pax*capacity(layout,'duty')*5:0
  const food=capacity(layout,'restaurant'),access=capacity(layout,'premium')
  const diners=food?Math.floor(pax/2):0,guests=access?Math.floor(pax/4):0
  const dining=diners*food*8,premium=guests*access*24
  const cafe=Math.floor(320*(pax-diners)/24*spending)*roomCount(layout,'cafe')
  const lounge=Math.floor(440*(pax-guests)/24*spending)*roomCount(layout,'lounge')
  const facilityCosts=layout.rooms.reduce((n,r)=>n+(r?overhead(r.kind)*(r.level??1):0),0)
  const fuel=Math.ceil(route.km*model.burn/10),maintenance=model.upkeep+Math.floor((100-a.condition)*model.upkeep/100)
  const crew=a.crew,wages=96+35*((job?0:crew.checkin+crew.baggage)+crew.engineer+crew.ground)
  const airfield=strips[a.gate?clock(s,a.gate)?.strip??'main':'main'].fee,terminalOverhead=terminals[site(a.gate)].fee
  const operations=job?airfield+220+80+jobsCost(s,job.handling):facilityCosts+airfield+terminalOverhead+(a.gate?stands[a.gate].overhead:0)+Math.max(0,pax-24)*2,fees=route.fee
  const revenue=(job?.payment??0)+tickets+service+commercial+cafe+lounge+dining+premium+duty,expenses=fuel+maintenance+wages+operations+fees
  return {...(job?{tonnes:job.tonnes,freight:job.payment}:{}),duty,dining,premium,tail:a.id,route:a.route,pax,tickets,service,commercial,cafe,lounge,fuel,maintenance,wages,operations,fees,revenue,expenses,net:revenue-expenses}
}
export function settle(s:Airport,a:Tail){
  if(!a.gate||clock(s,a.gate).phase!=='TAKEOFF'||a.cycle!==a.flights+1)return false
  const r=quote(s,a)
  s.book.revenue+=r.revenue;s.book.expenses+=r.expenses;s.book.byRoute[a.route]=(s.book.byRoute[a.route]??0)+r.net
  s.book.trend.push({route:a.route,net:r.net});if(s.book.trend.length>12)s.book.trend.shift()
  a.profit+=r.net;a.flights++;s.flights++;s.delivered+=r.pax
  if(international(a.route))s.internationalFlights=(s.internationalFlights??0)+1
  if(a.model==='titan'){
    const cargo=s.cargo!
    cargo.deliveries++;cargo.tonnes+=r.tonnes!;cargo.net+=r.net
    if((a.holdTicks??0)<400)cargo.onTime++
    s.reputation.last=s.flights;s.reputation.delta=0
  }else observeDeparture(s,a,r.pax)
  advanceTier(s)
  if(a.repairedAt!==undefined&&s.reputation.delta>0&&s.reputation.score>a.repairedAt){s.missions.recovered=true;delete a.repairedAt}
  recordProjects(s)
  a.condition=Math.max(0,a.condition-Math.max(1,3-a.crew.engineer))
  logCash(s,(r.tonnes?r.tonnes+' t freight · ':'')+routes[a.route].name+' · SB '+a.id,r.net,r)
  if(a.model!=='titan')recordContractFlight(s,a)
  delete a.event
  return true
}
export function commission(s:Airport){
  if(!s.unlocked.includes('lakeside'))s.unlocked.push('lakeside')
  s.fleet.push(newTail(s.nextId++,'sparrow','B2','lakeside'))
}
export function routeRequirement(s:Airport,r:Route){
  const v=routes[r]
  if('tier' in v){
    if((s.tier??1)<v.tier)return 'Requires '+tiers[v.tier-1].name
    if(international(r)&&!borderReady(s))return 'Requires Crown immigration'
    if(s.reputation.score<v.rep)return 'Requires reputation '+v.rep
    if(runwayLevel(s)<v.runway)return 'Requires runway grade '+v.runway
  }
  return s.flights<v.flights?'Requires '+v.flights+' departures':s.cash<v.price?'Insufficient capital':''
}
export function unlock(s:Airport,r:Route){
  if(!Object.hasOwn(routes,r)||s.unlocked.includes(r)||routeRequirement(s,r)||s.flights<routes[r].flights||s.cash<routes[r].price)return false
  s.unlocked.push(r);logCash(s,'Route · '+routes[r].name,-routes[r].price);return true
}
export function purchase(s:Airport,m:Model,expectedId:number){
  if(m==='titan'&&(!s.cargo?.warehouse||!gateIds.some(g=>cargoStand(g)&&gateGrade(s,g)===3)))return false
  if(!Object.hasOwn(models,m)||s.nextId!==expectedId||s.fleet.length>=(s.secondGate?16:15)||s.cash<models[m].price||
    !gateIds.some(g=>gateGrade(s,g)>=models[m].grade))return false
  const route=s.unlocked.find(r=>compatible(m,r));if(!route)return false
  s.fleet.push(newTail(s.nextId++,m,null,route));logCash(s,'Purchase · '+models[m].name,-models[m].price);return true
}
export function dispatch(s:Airport,id:number,g:Gate|null,r:Route,interval:1|2=1){
  const a=s.fleet.find(t=>t.id===id)
  if(!a||a.visit||a.shop||active(s,a)||!s.unlocked.includes(r)||!compatible(a.model,r)||![1,2].includes(interval))return false
  if(g!==null){
    if(a.model==='titan'&&cargoLock(s,a,g,r))return false
    const occupant=atGate(s,g)
    if(!gateIds.includes(g)||!borderGate(s,g,r)||runwayLevel(s)<models[a.model].grade||gateGrade(s,g)<models[a.model].grade||(occupant&&occupant!==a))return false
  }
  if(a.gate){clock(s,a.gate).ticks=0;delete clock(s,a.gate).queued}
  delete a.clearance;delete a.screening
  a.gate=g;a.route=r;a.grounded=!g;a.interval=interval
  if(g){const f=clock(s,g);f.phase='DEPARTED';f.ticks=0}
  return true
}
export function sell(s:Airport,id:number){
  const a=s.fleet.find(t=>t.id===id)
  if(!a||a.id===1||a.visit||!a.grounded||a.shop||active(s,a))return false
  if(a.gate){clock(s,a.gate).ticks=0;delete clock(s,a.gate).queued}
  s.fleet.splice(s.fleet.indexOf(a),1);logCash(s,'Sale · '+models[a.model].name,Math.floor(models[a.model].price*.55));return true
}

export const recruitment=250
export function changeStaff(s:Airport,role:Role,change:1|-1,expected:number){
  if(!Object.hasOwn(roles,role)||![-1,1].includes(change)||s.staff[role]!==expected)return false
  const total=expected+change
  if(total<0||total>3||(change>0&&s.cash<recruitment))return false
  if(role!=='engineer'&&total<(s.harborStaff?.[role]??0)+(s.crownStaff?.[role]??0)){
    const assigned=s.crownStaff?.[role]?s.crownStaff:s.harborStaff!
    assigned[role]=assigned[role]!-1
  }
  s.staff[role]=total;logCash(s,(change>0?'Hire · ':'Dismiss · ')+roles[role],change>0?-recruitment:0)
  return true
}
export function repairCost(a:Tail){
  return models[a.model].upkeep+Math.ceil((100-a.condition)*models[a.model].upkeep/25)
}
export function repairTicks(s:Airport,a:Tail){
  const wear=100-a.condition
  const ticks=wear<=20?50+2*wear:wear<=50?90+5*(wear-20):wear<=80?240+7*(wear-50):450+15*(wear-80)
  return Math.ceil(ticks*(1+.08*(models[a.model].grade-1))/((1+s.staff.engineer)*(1+.25*(s.cargo?.hangar??0))))
}
export function repair(s:Airport,id:number,quotedCost?:number){
  const a=s.fleet.find(t=>t.id===id)
  if(!a||a.visit||a.shop||a.condition===100)return false
  const cost=repairCost(a)
  if(s.cash<cost||(quotedCost!==undefined&&quotedCost!==cost))return false
  a.shop=repairTicks(s,a);a.grounded=true
  s.book.expenses+=cost;a.profit-=cost
  logCash(s,'Maintenance · SB '+a.id,-cost);return true
}
export function serviceHangar(s:Airport){
  for(const a of s.fleet){
    if(a.visit||a.shop===0||active(s,a))continue
    a.shop--
    if(a.shop===0){
      a.repairedAt=s.reputation.score;a.condition=100
      logCash(s,'Service complete · SB '+a.id,0)
    }
  }
}

export function suspendRoute(s:Airport,r:Route,hold:boolean){
  if(!s.unlocked.includes(r)||s.suspended.includes(r)===hold)return false
  if(hold)s.suspended.push(r)
  else s.suspended.splice(s.suspended.indexOf(r),1)
  return true
}
