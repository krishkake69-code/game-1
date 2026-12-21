import {it,expect} from 'vitest'
import {initial,decode,tick} from '../src/simulation/airport'
import {repair,repairTicks,repairCost,dispatch} from '../src/simulation/fleet'
import {openGate} from '../src/simulation/concourse'
import {bookVisit,release,visitStatus} from '../src/simulation/visits'
import {holder} from '../src/simulation/traffic'
import {worldActions} from '../src/ui/worldActions'

it('keeps paid v6 bench jobs and live manifests on migration',()=>{
  const s=initial(),a=s.fleet[0]
  a.condition=40
  expect(repair(s,a.id)).toBe(true)
  expect(decode(structuredClone(s))).toEqual(s)
  expect(a.visit).toBeUndefined()
})
it('prices and times every condition monotonically, with a mandatory minimum safety check',()=>{
  const s=initial(),a=s.fleet[0]
  for(let i=99;i>0;i--){
    a.condition=i
    const time=repairTicks(s,a),cost=repairCost(a)
    a.condition--
    expect(repairTicks(s,a)).toBeGreaterThan(time)
    expect(repairCost(a)).toBeGreaterThanOrEqual(cost)
  }
  expect(repairTicks(s,a)).toBeLessThanOrEqual(900)
  s.phase='DEPARTED';s.cash=0
  for(let n=0;n<90;n++)tick(s)
  expect(s.phase).toBe('DEPARTED')
  expect(s.cash).toBe(0)
  for(let n=0;n<60;n++)tick(s)
  expect(a.condition).toBeGreaterThan(0)
})
it('queues two visits, restores every leg, blocks traffic and waits for return clearance',()=>{
  let s=initial()
  s.flights=1;s.cash=30000
  expect(openGate(s)).toBe(true)
  const cash=s.cash
  for(const a of s.fleet){
    a.condition=37
    const cost=repairCost(a)
    expect(bookVisit(s,a.id,cost)).toBe(true)
    expect(bookVisit(s,a.id,cost)).toBe(false)
  }
  expect(s.cash).toBe(cash-s.book.expenses)
  const seen=new Set<string>()
  let returned=0
  for(let n=0;n<8000&&(returned<2||s.fleet.some(a=>a.visit));n++){
    tick(s)
    const busy=s.fleet.filter(a=>a.visit&&a.visit.stage!=='queue')
    if(busy.length>1)throw Error('bay occupied twice')
    const a=busy[0],v=a?.visit
    if(!v)continue
    if(v.stage==='in'||v.stage==='out'){
      if(holder(s,'main')||holder(s,'sound'))throw Error('unsafe taxi')
    }
    const key=a.id+v.stage
    if(!seen.has(key)){
      seen.add(key)
      expect(visitStatus(a)).toBeTruthy()
      expect(dispatch(s,a.id,null,a.route)).toBe(false)
      const copy=decode(structuredClone(s))
      expect(copy).toEqual(s);s=copy!
    }
    if(v.stage==='ready'&&v.ticks===0){
      expect(a.condition).toBe(100)
      expect(worldActions(s)[0].key).toBe('return')
      const payment=s.cash
      expect(release(s,a.id)).toBe(true)
      expect(release(s,a.id)).toBe(false)
      expect(s.cash).toBe(payment)
      returned++
    }
  }
  expect(returned).toBe(2)
  for(let n=0;n<500;n++)tick(s)
  expect(s.fleet.every(a=>!a.grounded&&!a.visit&&!a.shop)).toBe(true)
  for(const id of [1,2])for(const stage of ['in','work','ready','out'])expect(seen.has(id+stage)).toBe(true)
})

import {Box3,Object3D} from 'three'
import {aircraft,disposeAircraft} from '../src/rendering/models'
import {placeServicePlane} from '../src/rendering/service'
import {bay,inboundTime,towTime} from '../src/simulation/visits'
import {models,type Model} from '../src/simulation/fleet'
import {gateIds,stands} from '../src/config/airfield'

it('clears the shutter with each real model and reaches all twelve stands without a visible jump',()=>{
  for(const m of Object.keys(models) as Model[]){
    const plane=aircraft('#457090',m)
    const box=new Box3().setFromObject(plane)
    expect(Math.max(box.max.z,-box.min.z)).toBeLessThan(bay.width/2-.2)
    expect(Math.max(box.max.x,-box.min.x)).toBeLessThan(bay.depth/2-.2)
    expect(box.max.y+.16).toBeLessThan(3.9)
    disposeAircraft(plane)
  }
  const obj=new Object3D()
  for(const g of gateIds){
    for(const stage of ['in','out'] as const){
      const total=stage==='in'?inboundTime:towTime(g)
      for(let ticks=total;ticks>=0;ticks--){
        const previous=obj.position.clone()
        const lift=placeServicePlane(obj,{stage,ticks,booked:0},g,3,0)
        if(ticks<total&&previous.distanceTo(obj.position)>1.1)throw Error('gap '+g)
        if(Math.abs(obj.position.z-bay.door)<5.1&&Math.abs(obj.position.x-bay.x)<5){
          expect(lift).toBe(1)
          expect(obj.rotation.y).toBe(Math.PI/2)
        }
      }
      const end=stage==='in'?bay:stands[g]
      expect(obj.position.x).toBeCloseTo(end.x)
      expect(obj.position.z).toBeCloseTo(end.z)
    }
  }
})

it('resets an interrupted critical check and respects a paused route without locking traffic',()=>{
  const s=initial(),a=s.fleet[0]
  s.phase='DEPARTED';s.ticks=88;a.condition=0
  expect(bookVisit(s,a.id,repairCost(a))).toBe(true)
  for(let n=0;n<1100;n++)tick(s)
  expect(a.visit?.stage).toBe('ready')
  expect(decode(structuredClone(s))).toEqual(s)
  s.suspended.push(a.route)
  expect(release(s,a.id)).toBe(true)
  for(let n=0;n<160;n++)tick(s)
  expect(a.visit?.stage).toBe('cleared')
  expect(worldActions(s)[0].label).toBe('Resume route')
  expect(s.flights).toBe(0)
  s.suspended=[]
  for(let n=0;n<160;n++)tick(s)
  expect(a.visit).toBeUndefined()
  expect(a.grounded).toBe(false)
})
