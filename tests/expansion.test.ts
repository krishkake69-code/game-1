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
import {buildHarbor,built,clock,construct,gateIds,stands} from '../src/simulation/infrastructure'
import {baseStaff,dispatch,purchase,quote} from '../src/simulation/fleet'
import {openGate,place} from '../src/simulation/concourse'
import {upgrade} from '../src/simulation/airport'
function six(){
  const s=initial();s.cash=200000;s.flights=1;upgrade(s);openGate(s)
  expect(construct(s,'east')).toBe(true)
  expect(construct(s,'B1')).toBe(false);expect(buildHarbor(s,'terminal')).toBe(false)
  expect(buildHarbor(s,'land')).toBe(true);expect(buildHarbor(s,'terminal')).toBe(true)
  const cash=s.cash;expect(buildHarbor(s,'terminal')).toBe(false);expect(s.cash).toBe(cash)
  for(const g of ['A2','A3','B1','B3'] as const){
    expect(construct(s,g)).toBe(true);const id=s.nextId
    expect(purchase(s,'sparrow',id)).toBe(true);expect(dispatch(s,id,g,'greenfield')).toBe(true)
  }
  return s
}
it('processes two terminal queues concurrently and settles only local spending',()=>{
  const s=six();s.phase='BOARDING';s.ticks=12
  Object.assign(clock(s,'B1'),{phase:'BOARDING',ticks:12});place(s,0,'kiosk',0,true);place(s,1,'cafe',0,true)
  tick(s);expect(s.ticks).toBe(14);expect(clock(s,'B1').ticks).toBe(14)
  place(s,2,'kiosk',0,true);tick(s);expect(s.ticks).toBe(16);expect(clock(s,'B1').ticks).toBe(17)
  expect(quote(s,s.fleet[0]).cafe).toBe(0);expect(quote(s,s.fleet.at(-1)!).cafe).toBe(320)
  expect(decode({...s,infrastructure:{...s.infrastructure,harbor:false}})).toBeNull()
})
it('runs six active gates for twelve hours with exclusive movement and reloads',()=>{
  let s=six();s.staff.checkin=2
  const start=performance.now()
  for(let i=0;i<432000;i++){
    tick(s)
    if(gateIds.filter(g=>built(s,g)&&onMovementArea(clock(s,g))).length>1)throw Error('Movement conflict')
    if(i%36000===0)s=decode(JSON.parse(JSON.stringify(s)))!
  }
  const flights=s.fleet.map(a=>a.flights)
  expect(Math.min(...flights)).toBeGreaterThan(100)
  expect(s.fleet.filter(a=>stands[a.gate!].terminal==='B').every(a=>a.crew.checkin===baseStaff().checkin)).toBe(true)
  console.info('Six-gate 12h soak',{flights,ms:Math.round(performance.now()-start),bytes:JSON.stringify(s).length})
})
import {collectAway,markTime,returnFromBreak} from '../src/simulation/offline'
it('compares starter overnight policies while protecting the existing claim',()=>{
  const s=initial();for(let i=0;i<36000;i++)tick(s)
  const historical=(s.book.revenue-s.book.expenses)/3600
  const old=Math.floor(8*3600*historical*.5)
  const tapered=Math.floor(historical*3600*(.5+7*.1))
  const reduced=Math.floor(historical*3600*8*.05)
  markTime(s,1000);returnFromBreak(s,1000+8*3600000)
  expect(s.offline?.pending).toBe(12000)
  console.info('8h starter policies',{old,tapered,reduced,fleetCeiling:s.offline?.pending})
  s.offline!.pending=old
  const copy=decode(JSON.parse(JSON.stringify(s)))!
  expect(collectAway(copy)).toBe(old);expect(collectAway(copy)).toBe(0)
})
it('funds Harbor expansion from a new airport through normal flights',()=>{
  const s=initial();let terminal=0
  for(let i=1;i<180000;i++){
    tick(s);if(i%10)continue
    if(s.level===1){upgrade(s);continue}
    if(!s.secondGate){openGate(s);continue}
    if(!s.infrastructure.east){construct(s,'east');continue}
    if(!s.infrastructure.harbor){buildHarbor(s,'land');continue}
    if(!s.infrastructure.terminalB){if(buildHarbor(s,'terminal'))terminal=i/10;continue}
    if(construct(s,'B1'))break
  }
  expect(built(s,'B1')).toBe(true)
  console.info('Self-funded expansion (simulation seconds)',{terminal,firstHarborGate:s.elapsed/10})
})

it('migrates a heavy aircraft mid-flight and prevents fresh dispatch on a short runway',()=>{
  const s=initial();s.cash=120000;s.level=2;s.pier=true;s.flights=1;openGate(s)
  const tail=s.fleet[1];tail.model='atlas';tail.route='meridian';s.unlocked.push('meridian')
  s.phase='PARKED';s.secondary.phase='LANDING';s.secondary.ticks=12
  delete s.infrastructure.runway
  const save=JSON.parse(JSON.stringify(s))
  const next=decode(save)!
  expect(runwayLevel(next)).toBe(3);expect(next.secondary).toEqual(s.secondary);expect(next.fleet).toEqual(s.fleet)
  next.secondary.phase='DEPARTED';next.secondary.ticks=0
  expect(dispatch(next,tail.id,null,'meridian')).toBe(true)
  next.infrastructure.runway=2;expect(dispatch(next,tail.id,'B2','meridian')).toBe(false)
  expect(orderRunway(next,3)).toBe(true);tick(next)
  expect(dispatch(next,tail.id,'B2','meridian')).toBe(true)
})
