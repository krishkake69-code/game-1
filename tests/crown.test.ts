import {it,expect} from 'vitest'
import {initial,decode,tick} from '../src/simulation/airport'
it('keeps pre-Crown v6 airports unchanged at load',()=>{
  const s=initial();tick(s)
  expect(decode(structuredClone(s))).toEqual(s)
})
import {hub} from './hub'
import {buildCrown,clock,gateIds,construct,built} from '../src/simulation/infrastructure'
import {allocate,changeStaff,dispatch,purchase,quote,terminalCrew} from '../src/simulation/fleet'
import {conflicts,fundSound,holder,onMovementArea} from '../src/simulation/traffic'
import {place} from '../src/simulation/concourse'
function crown(){
  const s=hub()
  expect(buildCrown(s,'terminal')).toBe(false)
  fundSound(s,'bank');fundSound(s,'pave')
  expect(construct(s,'C1')).toBe(false)
  for(const p of ['crown','terminal','hall','logistics'] as const){
    expect(buildCrown(s,p)).toBe(true);expect(buildCrown(s,p)).toBe(false)
  }
  return s
}
it('isolates three terminal rosters, queues, facilities and overhead',()=>{
  const s=crown()
  const id=s.nextId
  construct(s,'C1');purchase(s,'sparrow',id);dispatch(s,id,'C1','greenfield')
  place(s,0,'restaurant',0,'C');changeStaff(s,'checkin',1,0)
  expect(allocate(s,'checkin',1,0,'C')).toBe(true)
  expect(allocate(s,'checkin',1,0,'B')).toBe(false)
  expect(terminalCrew(s,'A').checkin).toBe(0)
  for(const g of ['A1','B1','C1'] as const){
    const f=clock(s,g),a=s.fleet.find(t=>t.gate===g)!
    f.phase='BOARDING';f.ticks=0
    a.crew=terminalCrew(s,g==='C1'?'C':g==='B1'?'B':'A')
    const r=quote(s,a)
    expect(r.dining).toBe(g==='C1'?384:0)
    expect(r.operations).toBe(g==='C1'?412:g==='B1'?244:104)
  }
  tick(s)
  expect([s.ticks,clock(s,'B1').ticks,clock(s,'C1').ticks]).toEqual([2,1,3])
  expect(decode(structuredClone(s))).toEqual(s)
  expect(decode({...s,crownStaff:{checkin:2}})).toBeNull()
})
it.each([8,12])('operates %i assigned aircraft with no conflicting reservations',count=>{
  let s=crown();s.cash+=150000
  for(const g of gateIds.slice(6,count)){
    const id=s.nextId
    if(g==='A1'||g==='B2')throw Error(g)
    expect(construct(s,g)).toBe(true)
    expect(purchase(s,'sparrow',id)&&dispatch(s,id,g,'greenfield')).toBe(true)
  }
  const start=performance.now()
  for(let n=1;n<=72000;n++){
    tick(s)
    const a=holder(s,'main'),b=holder(s,'sound')
    if((a&&b&&conflicts(a,b))||gateIds.filter(g=>built(s,g)&&onMovementArea(clock(s,g))).length!==Number(!!a)+Number(!!b))throw Error('conflict')
    if(n%12000===0){s=decode(structuredClone(s))!;expect(s).toBeTruthy()}
  }
  console.info(count,s.fleet.map(a=>a.flights),performance.now()-start)
  expect(Math.min(...s.fleet.map(a=>a.flights))).toBeGreaterThan(9)
})
