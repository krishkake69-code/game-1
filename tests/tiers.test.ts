import {expect,it} from 'vitest'
import {initial,decode,tick,upgrade} from '../src/simulation/airport'
import {advanceTier,tiers} from '../src/simulation/tiers'
import {buildHarbor,construct,orderRunway} from '../src/simulation/infrastructure'
import {openGate,place} from '../src/simulation/concourse'
import {dispatch,purchase,quote,repair} from '../src/simulation/fleet'
import {collectAway,returnFromBreak} from '../src/simulation/offline'

it('uses the operating tail condition and maintenance restores reliability',()=>{
  const s=initial(),a=s.fleet[0];a.condition=10
  while(!s.flights)tick(s)
  const worn=s.reputation.history.at(-1)!
  expect(worn.condition).toBe(10)
  const r=structuredClone(s.reputation)
  returnFromBreak(s,100000);returnFromBreak(s,10000000);collectAway(s)
  expect(s.reputation).toEqual(r)
  expect(repair(s,a.id)).toBe(true)
  while(a.shop)tick(s)
  a.grounded=false
  while(s.flights<2)tick(s)
  const healthy=s.reputation.history.at(-1)!
  expect(healthy.hold).toBe(worn.hold);expect(healthy.condition).toBe(100)
  expect(healthy.reliability).toBeGreaterThan(worn.reliability)
})
it('qualifies developed v6 saves, keeps earned status and credits benefits only on flights',()=>{
  const s=initial();s.cash=200000;s.flights=300;s.reputation.score=s.reputation.peak=90
  upgrade(s);openGate(s);expect(s.tier).toBe(1)
  orderRunway(s,2);expect(s.tier).toBe(1)
  while(s.infrastructure.runwayOrder)tick(s)
  expect(s.tier).toBe(2)
  construct(s,'east');construct(s,'A2');construct(s,'A3');buildHarbor(s,'land')
  expect(s.tier).toBe(2);buildHarbor(s,'terminal');expect(s.tier).toBe(3)
  const legacy=structuredClone(s);delete legacy.tier
  const copy=decode(legacy)!
  expect(copy.tier).toBe(3);expect(copy.fleet).toEqual(s.fleet);expect(copy.book).toEqual(s.book)
  const balance=s.cash;s.reputation.score=0
  advanceTier(s);advanceTier(s);expect(s.cash).toBe(balance);expect(s.tier).toBe(3)
  expect(decode(JSON.parse(JSON.stringify(s)))?.tier).toBe(3)
  expect(quote(s,s.fleet[0]).service).toBe(8*24)
  expect(tiers.slice(3).every(t=>t.future)).toBe(true)
  expect(decode({...s,tier:4})).toBeNull()
})
it('earns both certifications on a self-funded airport without future construction',()=>{
  const s=initial(),times:number[]=[]
  for(let i=0;i<100000&&times.length<2;i++){
    const old=s.tier;tick(s)
    if(i%10===0){
      if(!s.rooms[0])place(s,0,'cafe',0)
      else if(!s.secondGate)openGate(s)
      else if(s.infrastructure.runway===1)orderRunway(s,2)
      else if(s.level===1)upgrade(s)
      else if(!s.infrastructure.east)construct(s,'east')
      else if(!s.infrastructure.stands.A2)construct(s,'A2')
      else if(!s.infrastructure.stands.A3)construct(s,'A3')
      else if(!s.infrastructure.harbor)buildHarbor(s,'land')
      else if(!s.infrastructure.terminalB)buildHarbor(s,'terminal')
      else if(s.fleet.length<4){
        const id=s.nextId
        if(purchase(s,'sparrow',id))dispatch(s,id,s.fleet.length===3?'A2':'A3','greenfield')
      }
    }
    if(s.tier!==old)times.push(s.elapsed/600)
  }
  expect(s.tier).toBe(3);expect(s.cash).toBeGreaterThanOrEqual(0)
  console.info('Fresh airport tier minutes',times)
})
