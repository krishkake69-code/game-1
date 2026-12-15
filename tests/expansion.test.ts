import {expect,it} from 'vitest'
import {decode,initial,onMovementArea,tick} from '../src/simulation/airport'
import {orderRunway,runwayLevel} from '../src/simulation/infrastructure'
import {movementPaths} from '../src/rendering/world'
it('pays once, restores pending works and moves thresholds after clearance',()=>{
  const s=initial();s.cash=100000
  expect(orderRunway(s,3)).toBe(false);expect(orderRunway(s,2)).toBe(true);expect(orderRunway(s,2)).toBe(false)
  const a=decode(JSON.parse(JSON.stringify(s)))!
  while(onMovementArea(a)){expect(runwayLevel(a)).toBe(1);tick(a)}
  tick(a);expect(runwayLevel(a)).toBe(2);expect(a.cash).toBe(86000)
  const p=movementPaths('A1',[],2)
  expect(p.get('LANDING')!.getPoint(0).x).toBe(-35);expect(p.get('LANDING')!.getPoint(1).x).toBe(16)
})
import {improveStand} from '../src/simulation/stands'
import {gateGrade} from '../src/simulation/fleet'
it('upgrades each built stand independently and retains its paid grade',()=>{
  const s=initial();expect(improveStand(s,'A2',2)).toBe(false)
  expect(improveStand(s,'A1',2)).toBe(true);expect(improveStand(s,'A1',2)).toBe(false)
  expect(improveStand(s,'A1',3)).toBe(false);expect(s.cash).toBe(4800)
  expect(gateGrade(decode(JSON.parse(JSON.stringify(s)))!,'A1')).toBe(2)
})
