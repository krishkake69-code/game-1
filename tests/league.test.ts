import {expect,it} from 'vitest'
import {decode,initial,tick,upgrade} from '../src/simulation/airport'
import {airlineValue,recordLeague,rivals,rivalValue,standing} from '../src/simulation/league'
import {claim,openGate,place,remove,upgradeRoom} from '../src/simulation/concourse'
import {purchase,sell} from '../src/simulation/fleet'
import {orderRunway} from '../src/simulation/infrastructure'
import {markTime,returnFromBreak} from '../src/simulation/offline'
import {maximum} from './maximum'
import {hub} from './hub'

it('migrates a live v6 airport without replaying earlier passes or losing state',()=>{
  for(const s of [initial(),hub(),maximum()]){
    for(let i=0;i<120;i++)tick(s)
    const legacy=structuredClone(s)
    delete legacy.leagueBest
    const copy=decode(structuredClone(legacy))!
    expect(copy).toEqual({...legacy,leagueBest:standing(s).rank})
    expect(recordLeague(copy)).toBe(false)
    expect(decode({...legacy,leagueBest:-100})).toEqual(copy)
  }
})
it('counts each owned asset once, including paid work awaiting runway clearance',()=>{
  const s=initial()
  expect(airlineValue(s)).toBe(18000)
  s.cash=100000
  const before=airlineValue(s)
  expect(upgrade(s)).toBe(true)
  expect(place(s,0,'security',0)).toBe(true)
  expect(upgradeRoom(s,0,1)).toBe(true)
  expect(upgradeRoom(s,0,2)).toBe(true)
  expect(purchase(s,'sparrow',2)).toBe(true)
  expect(orderRunway(s,2)).toBe(true)
  expect(airlineValue(s)).toBe(before)
  expect(sell(s,2)).toBe(true)
  expect(airlineValue(s)).toBe(before-3600)
  expect(remove(s,0)).toBe(true)
  expect(airlineValue(s)).toBe(before-3600-5625)
  s.flights=1
  const previous=airlineValue(s)
  expect(openGate(s)).toBe(true)
  expect(airlineValue(s)-previous).toBe(8000+1500-6600)
  expect(openGate(s)).toBe(false)
})
it('uses integer targets, distinct capped growth and a strict overtake',()=>{
  const s=initial()
  s.cash=17000
  expect(standing(s)).toMatchObject({rank:7,gap:1})
  s.cash++
  expect(recordLeague(s)).toBe(true)
  expect(standing(s).rank).toBe(6)
  expect(recordLeague(s)).toBe(false)
  s.elapsed=600
  expect(standing(s).rank).toBe(7)
  expect(s.leagueBest).toBe(6)
  expect(new Set(rivals.map(r=>r.rate)).size).toBe(6)
  for(const r of rivals){
    expect(rivalValue(r,600)).toBe(r.base+r.rate)
    expect(rivalValue(r,600*360)).toBe(rivalValue(r,Number.MAX_SAFE_INTEGER))
  }
  markTime(s,1000)
  const before=standing(s)
  returnFromBreak(s,28801000)
  expect(standing(s)).toEqual(before)
  expect(decode(structuredClone(s))!.leagueBest).toBe(6)
})
it('records a real grant once without any league payout or duplicate title',()=>{
  const s=initial()
  s.cash=16900;place(s,0,'kiosk',0)
  const before=s.cash
  expect(claim(s)).toBe(true)
  expect(recordLeague(s)).toBe(true)
  expect(s.cash-before).toBe(600)
  const copy=decode(structuredClone(s))!
  expect(recordLeague(copy)).toBe(false)
  expect(copy.book).toEqual(s.book)
})
