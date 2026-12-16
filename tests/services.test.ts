import {expect,it} from 'vitest'
import {decode,initial,tick} from '../src/simulation/airport'
import {place,upgradeRoom} from '../src/simulation/concourse'
import {quote} from '../src/simulation/fleet'
it('prices optional local services, limits upgrades and preserves express screening',()=>{
  const s=initial();s.cash=50000
  expect(place(s,0,'premium',0)).toBe(false)
  place(s,0,'security',0);place(s,1,'restaurant',0)
  expect(upgradeRoom(s,1,1)).toBe(true);expect(upgradeRoom(s,1,1)).toBe(false)
  const r=quote(s,s.fleet[0]);expect(r.dining).toBe(576);expect(r.operations).toBe(104+42+176)
  while(s.phase!=='BOARDING')tick(s)
  const copy=decode(JSON.parse(JSON.stringify(s)))!
  expect(copy.fleet[0].screening).toBeGreaterThan(0);tick(copy);expect(copy.ticks).toBe(2)
  s.infrastructure.harbor=true;s.infrastructure.terminalB={level:1,pier:false,rooms:Array(8).fill(null)}
  const b=quote(s,{...s.fleet[0],gate:'B1'});expect(b.dining).toBe(0)
})
import {allocate,dispatchCrew,terminalCrew} from '../src/simulation/fleet'
it('allocates one roster, honors active rotations and rejects stale transfers',()=>{
  const s=initial();s.staff.checkin=1
  expect(allocate(s,'checkin',1,0)).toBe(false)
  s.infrastructure.terminalB={level:1,pier:false,rooms:Array(8).fill(null)}
  s.fleet[0].crew.checkin=1;expect(allocate(s,'checkin',1,0)).toBe(true)
  expect(allocate(s,'checkin',1,0)).toBe(false)
  expect(terminalCrew(s,false).checkin).toBe(0);expect(dispatchCrew(s,'B1').checkin).toBe(0)
  s.phase='DEPARTED';expect(dispatchCrew(s,'B1').checkin).toBe(1)
})
import {unlock,compatible,routes,models,type Route,type Model} from '../src/simulation/fleet'
it('opens six profitable regional and domestic services only after their requirements',()=>{
  const s=initial();s.cash=100000;s.flights=60
  expect(unlock(s,'meadow')).toBe(false);expect(unlock(s,'pine')).toBe(true);expect(unlock(s,'pine')).toBe(false)
  s.tier=3;s.infrastructure.runway=2;s.reputation.score=60
  for(const r of ['pine','harbor','meadow','ironwood','emerald','northern'] as Route[]){
    if(r!=='pine')expect(unlock(s,r)).toBe(true)
    const options=(Object.keys(models) as Model[]).filter(m=>compatible(m,r))
    expect(options.length).toBeGreaterThan(0)
    for(const model of options){const q=quote(s,{...s.fleet[0],model,route:r,condition:0});expect(q.net).toBeGreaterThan(0);expect(q.pax).toBeLessThanOrEqual(models[model].seats)}
    expect(routes[r].km).toBeGreaterThan(0)
  }
})
import {recordProjects,claimMission} from '../src/simulation/missions'
import {remove} from '../src/simulation/concourse'
it('remembers completed projects after removing a facility and pays only once',()=>{
  const s=initial();place(s,0,'restaurant',0);recordProjects(s);remove(s,0)
  const resumed=decode(structuredClone(s))!
  expect(claimMission(resumed,'p2_dining')).toBe(true);expect(claimMission(resumed,'p2_dining')).toBe(false)
})
