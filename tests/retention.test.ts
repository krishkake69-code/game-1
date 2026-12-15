import {expect,it} from 'vitest'
import {initial,decode} from '../src/simulation/airport'
import {recordAchievements,achievementIds} from '../src/simulation/achievements'

it('extends a v6 award collection, retaining earned titles after a sale or reload',()=>{
  const s=initial();s.flights=5;s.onboarding.achievements=['first_departure']
  s.staff.checkin=2;recordAchievements(s);s.staff.checkin=0
  const restored=decode(JSON.parse(JSON.stringify(s)))!
  recordAchievements(restored)
  expect(achievementIds).toHaveLength(21)
  expect(restored.onboarding.achievements).toEqual(['first_departure','local_regular','staffed'])
  expect(restored.cash).toBe(10000)
})

import {collectAway,markTime,MAX_AWAY,overnightRate,returnFromBreak} from '../src/simulation/offline'
import {tick} from '../src/simulation/airport'
it('caps offline settlements using observed profit and rejects replay and backward time',()=>{
  const s=initial()
  for(let i=0;i<36000;i++)tick(s)
  const rate=overnightRate(s),now=1730000000000,cash=s.cash,clock=s.ticks
  expect(rate).toBeGreaterThan(0);expect(Math.floor(rate*3600)).toBeLessThanOrEqual((s.book.revenue-s.book.expenses)/2)
  markTime(s,now);returnFromBreak(s,now+24*3600000)
  const restored=decode(JSON.parse(JSON.stringify(s)))!
  expect(collectAway(restored)).toBe(Math.floor(MAX_AWAY*rate))
  returnFromBreak(restored,now);returnFromBreak(restored,now+24*3600000)
  expect(collectAway(restored)).toBe(0);expect(restored.cash).toBe(cash+Math.floor(MAX_AWAY*rate));expect(restored.ticks).toBe(clock)
  console.info('Offline balance: 1h observed profit, capped 8h credit',s.book.revenue-s.book.expenses,Math.floor(MAX_AWAY*rate))
  restored.fleet[0].grounded=true;expect(overnightRate(restored)).toBe(0)
  expect(decode({...s,offline:{anchor:-1,pending:Infinity}})?.cash).toBe(cash)
})
