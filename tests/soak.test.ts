import {it,expect} from 'vitest'
import {freightBase} from './hub'
import {tick,decode,onMovementArea} from '../src/simulation/airport'
import {clock,gateIds} from '../src/simulation/infrastructure'
import {conflicts,holder,fundSound} from '../src/simulation/traffic'
import {dispatch,purchase,unlock,allocate,changeStaff,repair,repairCost,manifest,atGate,models} from '../src/simulation/fleet'
import {fitDepot,inventory,storage} from '../src/simulation/logistics'
import {place,upgradeRoom} from '../src/simulation/concourse'

import {bookVisit,movingVisit,release} from '../src/simulation/visits'

async function soak(physical:boolean){
  let s=freightBase()
  fundSound(s,'heavy')
  for(const key of ['hangar','warehouse'] as const)fitDepot(s,key,s.cargo![key])
  unlock(s,'azure');unlock(s,'metro')
  changeStaff(s,'engineer',1,0);changeStaff(s,'checkin',1,0);allocate(s,'checkin',1,0,'C')
  changeStaff(s,'baggage',1,0);allocate(s,'baggage',1,0)
  place(s,1,'security',0,'C');place(s,2,'duty',0,'C');upgradeRoom(s,0,1,'C')
  for(const g of gateIds)if(!atGate(s,g)){
    const id=s.nextId,cargo=g==='C4'||g==='C5',abroad=g==='C1'||g==='C2'
    expect(purchase(s,cargo?'titan':abroad?'skyline':'sparrow',id)).toBe(true)
    expect(dispatch(s,id,g,cargo?g==='C4'?'metro':'lakeside':abroad?'azure':'greenfield')).toBe(true)
  }
  const start=s.cash,initialFlights=s.flights,initialPax=s.delivered,base=s.book.revenue-s.book.expenses
  let net=0,pax=0,tonnes=0,deliveries=0,repairs=0,legs=0,peak=0
  const begin=performance.now()
  for(let n=1;n<=2592000;n++){
    const before=s.flights;tick(s)
    let main=0,sound=0
    for(const g of gateIds){
      const f=clock(s,g)
      if(onMovementArea(f)){if(f.strip)sound++;else main++}
    }
    if(physical&&movingVisit(s)&&(main||sound))throw Error('unsafe tow')
    if(main>1||sound>1||(sound&&main&&conflicts(holder(s,'main')!,holder(s,'sound')!)))throw Error('conflicting movements')
    let pending=s.flights-before
    if(pending){
      for(const entry of s.book.recent){
        const r=entry.receipt
        if(!r)continue
        const a=s.fleet.find(a=>a.id===r.tail)!
        if(entry.at!==s.elapsed||r.pax<0||r.pax>models[a.model].seats||r.net!==r.revenue-r.expenses)throw Error('invalid receipt')
        if(r.tonnes){
          if(r.tonnes>60||r.tonnes<1||r.pax||r.revenue!==r.freight)throw Error('invalid freight')
          deliveries++;tonnes+=r.tonnes
        }
        net+=r.net;pax+=r.pax;legs++
        if(!--pending)break
      }
      if(pending)throw Error('missing receipt')
    }
    if(n%20===0){
      const count=inventory(s)
      if(count<0||count>storage(s)||!Number.isSafeInteger(s.cash)||s.cash<0)throw Error('invalid state')
      for(const a of s.fleet){
        if(physical&&a.visit?.stage==='ready')release(s,a.id)
        if(a.condition<70&&!a.shop&&!a.visit){
          const cash=s.cash
          if(!(physical?bookVisit(s,a.id,repairCost(a)):repair(s,a.id)))throw Error('repair')
          net-=cash-s.cash;repairs++
        }
        if(!a.shop&&a.grounded&&!a.visit)a.grounded=false
      }
    }
    if(n%36000===0){
      // Let the test worker deliver progress and service its message queue.
      await new Promise(resolve=>setTimeout(resolve,0))
      const json=JSON.stringify(s)
      peak=Math.max(peak,new TextEncoder().encode(json).length)
      const copy=decode(JSON.parse(json))!
      expect(copy).toEqual(s);s=copy
      expect(s.cash).toBe(start+net);expect(s.book.revenue-s.book.expenses).toBe(base+net)
      expect(s.delivered-initialPax).toBe(pax);expect(s.flights-initialFlights).toBe(legs)
      expect(s.cargo!.tonnes).toBe(tonnes);expect(s.cargo!.deliveries).toBe(deliveries)
      expect(s.book.recent.length).toBeLessThanOrEqual(40);expect(s.reputation.history.length).toBeLessThanOrEqual(12)
      if([12,24,72].includes(n/36000))console.info(physical?'Physical soak':'Mixed soak',n/36000,legs,pax,tonnes,deliveries,repairs,peak,Math.round(performance.now()-begin))
    }
  }
  console.info('Rotations',s.fleet.map(a=>a.flights).join('/'))
  expect(s.internationalFlights).toBeGreaterThan(100)
  expect(Math.min(...s.fleet.map(a=>a.flights))).toBeGreaterThan(200)
}
it('reconciles 72 hours of mixed operations through hourly reloads',()=>soak(false),180000)
it('reconciles 72 hours with serialized physical servicing',()=>soak(true),180000)
