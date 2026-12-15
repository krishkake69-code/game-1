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
