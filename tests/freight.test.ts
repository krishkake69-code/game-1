import {expect,it} from 'vitest'
import {decode,tick} from '../src/simulation/airport'
import {internationalHub} from './hub'
it('restores pre-logistics international airports without generating freight',()=>{
  const s=internationalHub()
  expect(decode(structuredClone(s))).toEqual(s)
})
import {freightBase} from './hub'
import {purchase,dispatch,repair,repairTicks,quote,unlock,settle} from '../src/simulation/fleet'
import {fitDepot,inventory,reserved,storage} from '../src/simulation/logistics'
import {clock} from '../src/simulation/infrastructure'
import {fundSound} from '../src/simulation/traffic'
import {advanceTier} from '../src/simulation/tiers'
it('bounds storage and excludes passenger consumption, dispatches once and shortens repairs',()=>{
  let s=freightBase()
  expect(fitDepot(s,'warehouse',0)).toBe(false)
  const id=s.nextId
  expect(purchase(s,'titan',id)).toBe(true);expect(purchase(s,'titan',id+1)).toBe(true)
  expect(dispatch(s,id,'C1','lakeside')).toBe(false)
  expect(dispatch(s,id,'C4','lakeside')).toBe(true)
  expect(dispatch(s,id,'C4','lakeside')).toBe(false)
  expect(dispatch(s,id+1,'C5','lakeside')).toBe(false)
  expect(reserved(s)).toBe(34)
  let saved=false
  for(let n=0;n<6000&&!s.cargo?.deliveries;n++){
    tick(s)
    if(inventory(s)>storage(s))throw Error('Overflow')
    if(!saved&&inventory(s)>0){s=decode(structuredClone(s))!;saved=true}
  }
  expect(saved).toBe(true)
  const a=s.fleet.find(t=>t.id===id)!
  expect(s.cargo?.tonnes).toBe(34);expect(settle(s,a)).toBe(false)
  const r=s.book.recent.find(e=>e.receipt?.tail===id)!.receipt!
  expect(r.revenue).toBe(18500);expect(r.pax+r.service+r.cafe+r.lounge+r.tickets+r.commercial).toBe(0)
  expect(r.net).toBe(s.cargo?.net)
  expect(fitDepot(s,'warehouse',1)).toBe(true);expect(dispatch(s,id+1,'C5','lakeside')).toBe(true)
  const before=repairTicks(s,a)
  fitDepot(s,'hangar',0);expect(repair(s,id)).toBe(true);expect(a.shop).toBeLessThan(before)
  expect(decode(structuredClone(s))?.cargo).toEqual(s.cargo)
})
it('certifies a functioning mixed fleet and keeps Tier 5 through a reputation drop',()=>{
  const s=freightBase()
  fundSound(s,'heavy');fitDepot(s,'hangar',0)
  const id=s.nextId
  unlock(s,'azure')
  purchase(s,'titan',id);expect(dispatch(s,id,'C4','greenfield')).toBe(true)
  purchase(s,'skyline',id+1);expect(dispatch(s,id+1,'C1','azure')).toBe(true)
  for(let n=0;n<9000&&(!s.cargo?.deliveries||!s.internationalFlights);n++)tick(s)
  expect(s.tier).toBe(4)
  s.reputation.score=s.reputation.peak=95;s.flights=250
  advanceTier(s);expect(s.tier).toBe(5)
  s.reputation.score=45;expect(decode(structuredClone(s))?.tier).toBe(5)
})
import {recordProjects,claimMission,MISSIONS} from '../src/simulation/missions'
import {markTime,returnFromBreak,collectAway} from '../src/simulation/offline'
it('recognizes hub projects once and never dispatches contracts during breaks',()=>{
  const s=freightBase(),id=s.nextId
  purchase(s,'titan',id);dispatch(s,id,'C4','greenfield')
  for(let n=0;n<3000;n++)tick(s)
  recordProjects(s)
  expect(MISSIONS.filter(m=>m.id.startsWith('p3_'))).toHaveLength(13)
  expect(claimMission(s,'p3_titan')).toBe(true)
  markTime(s,4000)
  const copy=decode(structuredClone(s))!
  returnFromBreak(copy,4000+86400000)
  expect(copy.cargo).toEqual(s.cargo);expect(copy.missions).toEqual(s.missions)
  expect(claimMission(copy,'p3_titan')).toBe(false)
  expect(collectAway(copy)).toBeGreaterThan(0)
  expect(collectAway(decode(structuredClone(copy))!)).toBe(0)
})
