import {expect,it} from 'vitest'
import {initial,tick,decode,upgrade} from '../src/simulation/airport'
import {airlineValue} from '../src/simulation/league'
import {beginBuild,buildSeconds} from '../src/simulation/building'
import {markTime,returnFromBreak} from '../src/simulation/offline'
import {openGate} from '../src/simulation/concourse'

it('leaves old v6 saves and live manifests intact and charges a build only once across a break',()=>{
  const s=initial()
  tick(s)
  expect(decode(structuredClone(s))).toEqual(s)
  const value=airlineValue(s)
  expect(beginBuild(s,'hall',3500)).toBe(true)
  expect(beginBuild(s,'hall',3500)).toBe(false)
  expect(s.cash).toBe(6500)
  expect(s.level).toBe(1)
  expect(airlineValue(s)).toBe(value)
  const ticks=buildSeconds('hall')*10
  markTime(s,1000);returnFromBreak(s,28801000)
  expect(s.construction![0].left).toBe(ticks)
  for(let n=1;n<ticks;n++)tick(s)
  const loaded=decode(structuredClone(s))!
  expect(loaded.level).toBe(1)
  tick(loaded)
  expect(loaded.level).toBe(2)
  expect(loaded.construction).toBeUndefined()
  expect(loaded.book.recent.filter(e=>e.amount===-3500)).toHaveLength(1)
  expect(loaded.cash).toBe(6500)
  expect(beginBuild(loaded,'hall',3500)).toBe(false)
})
it('locks only the reserved bay, rejects corrupt orders and activates facilities in order',()=>{
  const s=initial()
  expect(beginBuild(s,'room-A-0-security-2',4500)).toBe(true)
  expect(beginBuild(s,'room-A-0-kiosk-1',1600)).toBe(false)
  expect(beginBuild(s,'room-B-0-kiosk-1',1600)).toBe(false)
  expect(beginBuild(s,'room-A-1-kiosk-1',1600)).toBe(true)
  expect(beginBuild(s,'room-A-2-kiosk-1',1)).toBe(false)
  const bad=structuredClone(s)
  bad.construction![0].cost=-2
  expect(decode(bad)).toBeNull()
  expect(s.rooms[0]).toBeNull()
  for(let i=0;i<50;i++)tick(s)
  expect(s.rooms[0]).toEqual({kind:'security',turn:2})
  expect(beginBuild(s,'upgrade-A-0',2250)).toBe(true)
  for(let i=0;i<50;i++)tick(s)
  expect(s.rooms[0]?.level).toBe(2)
})
it('holds work for runway clearance and keeps east gates locked until land completion',()=>{
  let s=initial()
  s.cash=90000;s.flights=1;upgrade(s);openGate(s)
  expect(beginBuild(s,'runway',14000)).toBe(true)
  expect(beginBuild(s,'build-east',12000)).toBe(true)
  expect(beginBuild(s,'build-A2',7500)).toBe(false)
  tick(s)
  expect(s.construction![0].left).toBe(buildSeconds('runway')*10)
  for(let i=0;i<600;i++){
    tick(s)
    if(i%60===0)s=decode(structuredClone(s))!
  }
  expect(s.infrastructure.runway).toBe(2)
  expect(beginBuild(s,'build-A2',7500)).toBe(true)
  expect(s.infrastructure.stands.A2).toBeUndefined()
  for(let i=0;i<100;i++)tick(s)
  expect(s.infrastructure.stands.A2?.phase).toBe('DEPARTED')
})
