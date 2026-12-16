import {expect,it} from 'vitest'
import {initial,decode,tick,upgrade,onMovementArea} from '../src/simulation/airport'
import {openGate} from '../src/simulation/concourse'
import {clock,construct,buildHarbor,orderRunway,gateIds,built} from '../src/simulation/infrastructure'
import {dispatch,purchase} from '../src/simulation/fleet'

export function hub(){
  const s=initial();s.cash=650000;s.flights=100;s.reputation.score=s.reputation.peak=60
  openGate(s);upgrade(s);orderRunway(s,2);while(s.infrastructure.runwayOrder)tick(s)
  construct(s,'east');buildHarbor(s,'land');buildHarbor(s,'terminal')
  for(const g of ['A2','A3','B1','B3'] as const){
    expect(construct(s,g)).toBe(true)
    const id=s.nextId
    expect(purchase(s,'sparrow',id)&&dispatch(s,id,g,'greenfield')).toBe(true)
  }
  return s
}
it('restores legacy movement without a second runway or a new reservation',()=>{
  const s=hub();tick(s)
  const old=JSON.parse(JSON.stringify(s))
  delete old.infrastructure.traffic
  const restored=decode(old)!
  expect(restored.infrastructure.runway).toBe(2)
  expect(restored.fleet).toEqual(s.fleet)
  expect(restored.infrastructure.stands).toEqual(s.infrastructure.stands)
})
import {conflicts,eligible,fundSound,holder} from '../src/simulation/traffic'
import {taxiRoute} from '../src/simulation/taxiway'
it('charges once and waits for a clear strip before extending',()=>{
  const s=hub(),before=s.cash
  expect(fundSound(initial(),'bank')).toBe(false)
  expect(fundSound(s,'pave')).toBe(false)
  expect(fundSound(s,'bank')&&fundSound(s,'pave')).toBe(true)
  expect(fundSound(s,'pave')).toBe(false)
  expect(s.cash).toBe(before-190000)
  expect(eligible(s,'B3',{...s.fleet[0],model:'atlas'},'sound')).toBe(false)
  expect(eligible(s,'A1',s.fleet[0],'sound')).toBe(false)
  orderRunway(s,3)
  for(let n=0;n<1500&&(s.infrastructure.runwayOrder||!holder(s,'sound'));n++)tick(s)
  const gate=holder(s,'sound')!
  expect(gate).toBeTruthy()
  expect(fundSound(s,'heavy')).toBe(true);tick(s)
  expect(s.infrastructure.sound).toBe(2)
  for(let n=0;n<300;n++)tick(s)
  expect(s.infrastructure.sound).toBe(3)
  expect(eligible(s,'B3',{...s.fleet[0],model:'atlas'},'sound')).toBe(true)
  expect(taxiRoute('soundEntry','B1',['A2','B1'])[0]).toEqual([98,.16,22])
})
it('rejects duplicate or intersecting active reservations on reload',()=>{
  const s=hub();fundSound(s,'bank');fundSound(s,'pave')
  Object.assign(clock(s,'B3'),{phase:'APPROACH'})
  Object.assign(clock(s,'B1'),{phase:'APPROACH',strip:'sound'})
  expect(decode(s)).toBeNull()
  clock(s,'B3').strip='sound'
  expect(decode(s)).toBeNull()
})
it('increases six-gate throughput with separated movement paths and fair service',()=>{
  function trial(dual:boolean){
    let s=hub()
    if(dual){fundSound(s,'bank');fundSound(s,'pave')}
    const start=s.cash,profit=s.book.revenue-s.book.expenses
    for(let n=0;n<72000;n++){
      tick(s)
      const a=holder(s,'main'),b=holder(s,'sound')
      if((a&&b&&conflicts(a,b))||gateIds.filter(g=>built(s,g)&&onMovementArea(clock(s,g))).length!==Number(!!a)+Number(!!b))throw Error('conflict')
      if(n%3600===0){const copy=decode(structuredClone(s))!;expect(copy).toEqual(s);s=copy}
    }
    expect(s.cash-start).toBe(s.book.revenue-s.book.expenses-profit)
    const counts=s.fleet.map(a=>a.flights)
    expect(Math.min(...counts)).toBeGreaterThan(20)
    console.info('parallel trial',dual,counts,s.infrastructure.traffic,s.cash-start)
    if(dual)expect(s.infrastructure.traffic!.parallel).toBeGreaterThan(1000)
    return s.flights-100
  }
  expect(trial(true)).toBeGreaterThan(trial(false)*1.35)
})
import {movementPaths} from '../src/rendering/world'
import {Vector3} from 'three'
it('keeps sampled parallel paths separated and connected to the right thresholds',()=>{
  const gates=['A2','A3','B1','B3'] as const
  const points=(g:typeof gateIds[number],sound:boolean)=>{
    const paths=movementPaths(g,gates,3,sound)
    return [...paths.values()].flatMap(path=>Array.from({length:31},(_,i)=>path.getPointAt(i/30,new Vector3())))
  }
  for(const g of gates){
    const secondary=points(g,true)
    expect(secondary[0].z).toBe(22)
    for(const main of gateIds){
      if(conflicts(main,g))continue
      for(const p of points(main,false))for(const q of secondary)
        if(Math.hypot(p.x-q.x,p.z-q.z)<12.7)throw Error(main+' intersects '+g)
    }
  }
})
