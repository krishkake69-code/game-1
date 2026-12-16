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
