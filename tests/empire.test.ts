import {recordLeague,standing} from '../src/simulation/league'
import {satisfaction} from '../src/simulation/satisfaction'
import {catalog} from '../src/simulation/concourse'
import {routes,routeRequirement} from '../src/simulation/fleet'
import {it,expect} from 'vitest'
import {initial,tick,upgrade,decode,type Airport} from '../src/simulation/airport'
import {openGate,place,expand} from '../src/simulation/concourse'
import {orderRunway,construct,buildCrown,buildHarbor,gateIds,built,type Gate} from '../src/simulation/infrastructure'
import {fundSound} from '../src/simulation/traffic'
import {improveStand} from '../src/simulation/stands'
import {fitDepot} from '../src/simulation/logistics'
import {markTime,returnFromBreak} from '../src/simulation/offline'
import {atGate,allocate,changeStaff,dispatch,purchase,repair,unlock,type Model,type Route} from '../src/simulation/fleet'

function buy(s:Airport,m:Model,g:Gate,r:Route){
  if(atGate(s,g))return
  const id=s.nextId
  if(purchase(s,m,id)&&!dispatch(s,id,g,r))throw Error('Dispatch '+m+' '+g+' '+r)
}
function invest(s:Airport,mode:string){
  const i=s.infrastructure
  if(mode==='staff')for(const role of ['checkin','baggage','ground','engineer'] as const)if(s.staff[role]<2)changeStaff(s,role,1,s.staff[role])
  if(mode==='commercial')for(const [n,k] of (['cafe','lounge','restaurant','premium'] as const).entries())if(!s.rooms[n])place(s,n,k,0)
  if(!s.secondGate)return openGate(s)
  if(mode==='fleet'&&!s.unlocked.includes('coast'))unlock(s,'coast')
  if(i.runway===1)return orderRunway(s,2)
  if(s.level===1)return upgrade(s)
  if(!i.east)return construct(s,'east')
  if(!built(s,'A2'))return construct(s,'A2')
  if(!built(s,'A3'))return construct(s,'A3')
  if(mode==='fleet'&&s.unlocked.includes('coast'))buy(s,'falcon','A2','coast')
  if(!i.harbor)return buildHarbor(s,'land')
  if(!i.terminalB)return buildHarbor(s,'terminal')
  if(!s.rooms[0])place(s,0,'cafe',0)
  if(!s.rooms[1])place(s,1,'lounge',0)
  if(!s.rooms[2])place(s,2,'baggage',0)
  if(!s.rooms[3])place(s,3,'kiosk',0)
  if(!s.staff.engineer)changeStaff(s,'engineer',1,0)
  if(!atGate(s,'A2'))buy(s,'sparrow','A2','greenfield')
  if(!atGate(s,'A3'))buy(s,'sparrow','A3','lakeside')
  if((s.tier??1)<3)return
  if(!i.bank)return fundSound(s,'bank')
  if(!i.sound)return fundSound(s,'pave')
  if(i.runway===2)return orderRunway(s,3)
  if(!i.crown)return buildCrown(s,'crown')
  if(!i.terminalC)return buildCrown(s,'terminal')
  if(!built(s,'C1'))return construct(s,'C1')
  if(!built(s,'C2'))return construct(s,'C2')
  if(i.terminalC.level===1)return buildCrown(s,'hall')
  if(!i.grades?.C1)return improveStand(s,'C1',3)
  if(!i.terminalC.rooms[0])return place(s,0,'immigration',0,'C')
  for(const g of ['B1','B3'] as const)if(!built(s,g))return construct(s,g)
  if((s.tier??1)<4)return
  if(mode==='cargo'&&!s.cargo?.deliveries){
    if(!i.logistics)return buildCrown(s,'logistics')
    if(!built(s,'C4'))return construct(s,'C4')
    if(!i.grades?.C4)return improveStand(s,'C4',3)
    if(!s.cargo?.warehouse)return fitDepot(s,'warehouse',0)
    if(!atGate(s,'C4'))return buy(s,'titan','C4','lakeside')
  }
  if(!s.unlocked.includes('azure'))return unlock(s,'azure')
  if(!atGate(s,'C1'))return buy(s,'skyline','C1','azure')
  if(!i.terminalC.rooms[1])return place(s,1,'duty',0,'C')
  if(!i.terminalC.rooms[2])return place(s,2,'cafe',0,'C')
  if(!i.terminalC.rooms[3])return place(s,3,'lounge',0,'C')
  if(!i.terminalC.pier)return expand(s,'C')
  if(!i.terminalC.rooms[4])return place(s,4,'kiosk',0,'C')
  if(!i.terminalC.rooms[5])return place(s,5,'baggage',0,'C')
  if(!i.terminalC.rooms[6])return place(s,6,'security',0,'C')
  if(!s.crownStaff?.checkin){
    for(const r of ['checkin','baggage'] as const){
      if(!s.staff[r])changeStaff(s,r,1,0)
      allocate(s,r,1,0,'C')
    }
  }
  if(mode==='international'&&!atGate(s,'C2')){
    if(!s.unlocked.includes('meridianCity'))return unlock(s,'meridianCity')
    return buy(s,'horizon','C2','meridianCity')
  }
  if(i.sound===2)return fundSound(s,'heavy')
  if(!i.logistics)return buildCrown(s,'logistics')
  for(const g of ['B4','C3','C4','C5'] as const)if(!built(s,g))return construct(s,g)
  if(!i.grades?.C4)return improveStand(s,'C4',3)
  if(!s.cargo?.warehouse)return fitDepot(s,'warehouse',0)
  if(!s.cargo.hangar)return fitDepot(s,'hangar',0)
  if(!atGate(s,'C4'))return buy(s,'titan','C4','lakeside')
}
const modes=['staff','commercial','fleet','infrastructure','international','cargo']
it.each(modes)('measures fresh %s progression without rewards',mode=>{
  const s=initial(),milestones:number[]=[],credits:number[]=[],rows:string[]=[]
  const passes:number[]=[]
  let payroll=0,maintenance=0,sales=0,investment=0,infrastructure=0,gateTicks=0,assigned=0
  for(let n=1;n<=288000;n++){
    const tier=s.tier,count=s.flights;tick(s)
    if(s.flights>count){
      let left=s.flights-count
      for(const e of s.book.recent){
        const r=e.receipt;if(!r)continue
        payroll+=r.wages;maintenance+=r.maintenance;sales+=r.cafe+r.lounge+(r.dining??0)+(r.premium??0)+(r.duty??0)
        if(!--left)break
      }
    }
    if(n%20===0){
      for(const a of s.fleet){
        if(a.condition<75&&!a.shop){
          const before=s.cash;repair(s,a.id);maintenance+=before-s.cash
        }
        if(a.grounded&&!a.shop&&a.gate)a.grounded=false
      }
      const before=s.cash,entry=s.book.recent[0];invest(s,mode);investment+=before-s.cash
      if(before!==s.cash)for(const item of s.book.recent){
        if(item===entry)break
        if(!/^(Purchase ·|Route ·|Hire ·)/.test(item.label))infrastructure-=item.amount
      }
      assigned+=s.fleet.filter(a=>a.gate).length;gateTicks+=gateIds.filter(g=>built(s,g)).length
    }
    if(n%20===0&&s.leagueBest!==1)recordLeague(s)
    while(passes.length<7-s.leagueBest!)passes.push(+(n/600).toFixed(2))
    if(tier!==s.tier)milestones.push(+(n/600).toFixed(2))
    if(n===3000||tier!==s.tier){
      const copy=decode(structuredClone(s))!;expect(copy).toBeTruthy()
      markTime(copy,10000);returnFromBreak(copy,10000+28800000)
      expect(copy.cargo).toEqual(s.cargo);expect(copy.reputation).toEqual(s.reputation)
      credits.push(copy.offline!.pending)
    }
    if(n===1800||n===6000||n===18000||n===36000){
      const choices=Object.keys(routes).filter(r=>!s.unlocked.includes(r as Route)&&!routeRequirement(s,r as Route))
      const facilities=s.rooms.flatMap(room=>room?[catalog[room.kind].mark]:[]).join('+')
      const gates=gateIds.filter(g=>built(s,g)).length
      console.info('F2',mode,n/600,s.cash,s.book.revenue-s.book.expenses,s.flights,satisfaction(s).score,s.reputation.score,s.tier,
        gates,s.fleet.length,s.level,s.infrastructure.runway,facilities||'-',Object.values(s.staff).reduce((a,b)=>a+b,0),choices.join('+')||'-')
    }
    if(n%3000===0&&[5,10,20,30,60,120,240,480].includes(n/600)){
      const t=s.infrastructure.traffic!,mean=Math.round(s.fleet.reduce((acc,a)=>acc+a.condition,0)/s.fleet.length)
      rows.push([mode,n/600,s.cash,s.book.revenue-s.book.expenses,s.flights,s.delivered,s.cargo?.tonnes??0,s.reputation.score,mean,s.tier,infrastructure,sales,payroll,maintenance,Math.round(t.main*100/(t.age||1)),Math.round(t.sound*100/(t.age||1)),Math.round(100*assigned/gateTicks),s.cargo?.net??0].join(','))
    }
  }
  console.info('League',mode,passes.join('/'),standing(s).value)
  expect(passes).toHaveLength(6)
  expect(standing(s).rank).toBe(1)
  console.info('Empire '+mode+' '+milestones.join('/')+' offline '+credits.join('/')+'\n'+rows.join('\n'))
  expect(s.cash).toBe(10000+s.book.revenue-s.book.expenses-investment)
  expect(s.tier).toBe(5)
},30000)
