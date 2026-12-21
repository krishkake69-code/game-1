import {it,expect} from 'vitest'
import {initial,decode,upgrade} from '../src/simulation/airport'
import {construct,parcelCost} from '../src/simulation/infrastructure'
import {openGate,place,upgradeRoom,upgradePrice} from '../src/simulation/concourse'
import {repair,repairCost} from '../src/simulation/fleet'
import {worldActions,caption} from '../src/ui/worldActions'
import {intersects,positionPin} from '../src/ui/suggestion'

function regional(){
  const s=initial()
  s.onboarding.done=true;s.onboarding.step=6
  s.flights=1;s.cash=90000
  return s
}
it('leads a busy airport through real prerequisites with no preview debit',()=>{
  const s=regional()
  expect(worldActions(s).map(a=>a.key)).toContain('build-B2')
  expect(worldActions(s).map(a=>a.key)).not.toContain('build-east')
  upgrade(s);openGate(s)
  s.cash=parcelCost-5
  const saved=structuredClone(s),east=worldActions(s).find(a=>a.key==='build-east')!
  expect(caption(east,s.cash)).toBe('Need $5 more')
  expect(s).toEqual(saved)
  expect(construct(s,'east')).toBe(false)
  s.cash+=5
  expect(construct(s,'east')).toBe(true)
  expect(construct(s,'east')).toBe(false)
  const actions=worldActions(s).map(a=>a.key)
  expect(actions).not.toContain('build-east')
  expect(actions).toContain('build-A2')
  expect(s.cash).toBe(0)
})
it('exposes one service offer only while a worn plane is at the gate',()=>{
  const s=initial(),a=s.fleet[0]
  const service=()=>worldActions(s).find(p=>p.key==='repair')
  s.phase='PARKED'
  expect(service()).toBeUndefined()
  a.condition=49
  const quote=service()!
  expect(quote.cost).toBe(repairCost(a))
  s.phase='TAKEOFF';expect(service()).toBeUndefined()
  s.phase='BOARDING'
  expect(repair(s,a.id,quote.cost)).toBe(true)
  expect(service()).toBeUndefined()
  expect(repair(s,a.id,quote.cost)).toBe(false)
  expect(s.cash).toBe(10000-quote.cost!)
})
it('restores a real facility price and removes the offer at its last upgrade',()=>{
  const s=initial()
  s.onboarding.done=true;s.onboarding.step=6
  place(s,0,'security',0)
  const copy=decode(JSON.parse(JSON.stringify(s)))!
  const offer=()=>worldActions(copy).find(p=>p.key==='facility')
  expect(offer()?.cost).toBe(upgradePrice(copy.rooms[0]!))
  expect(upgradeRoom(copy,0,1)).toBe(true)
  copy.cash=10000
  expect(upgradeRoom(copy,0,2)).toBe(true)
  expect(offer()).toBeUndefined()
})
it('separates marker touch rectangles with a gap',()=>{
  const a={left:2,top:2,width:152,height:50}
  expect(intersects(a,{...a,top:54})).toBe(true)
  expect(intersects(a,{...a,left:159})).toBe(false)
})

it('follows guide progress even when rewards are still awaiting collection',()=>{
  const s=initial()
  expect(worldActions(s)).toHaveLength(0)
  s.flights=1;s.onboarding.step=3;s.onboarding.pending=[1,2];s.cash=20000
  expect(worldActions(s).map(a=>a.key)).toEqual(['firstRoom'])
  expect(place(s,0,'kiosk',0)).toBe(true)
  expect(worldActions(s).map(a=>a.key)).toEqual(['hall'])
  expect(upgrade(s)).toBe(true)
  expect(worldActions(s).map(a=>a.key)).toEqual(['build-B2'])
  expect(openGate(s)).toBe(true)
  expect(worldActions(s)).toEqual([])
  expect(s.onboarding.pending).toEqual([1,2,3,4])
})
it('offers to resume after repairs only when the aircraft is ready',()=>{
  const s=regional(),a=s.fleet[0]
  s.phase='DEPARTED';a.grounded=true;a.shop=100
  expect(worldActions(s).some(p=>p.key==='resume')).toBe(false)
  a.shop=0
  expect(worldActions(s)[0]).toMatchObject({key:'resume',gate:'A1'})
  a.grounded=false
  expect(worldActions(s).some(p=>p.key==='resume')).toBe(false)
})
it('tracks the projected anchor and keeps safe edges, center and previous pins clear',()=>{
  const area={left:14,top:62,right:374,bottom:760,w:390,h:844}
  const pin={left:0,top:0,width:198,height:50}
  expect(positionPin(pin,171,441,area,[])).toBe(true)
  expect(pin).toMatchObject({left:72,top:461})
  expect(positionPin(pin,166,445,area,[])).toBe(true)
  expect(pin.left).toBe(67)
  const other={...pin,width:152}
  expect(positionPin(other,166,445,area,[pin])).toBe(false)
  expect(positionPin(other,387,75,area,[pin])).toBe(true)
  expect(other.left+other.width).toBe(area.right)
  expect(other.top).toBeGreaterThan(area.top)
  expect(positionPin(other,1,710,area,[pin])).toBe(true)
  expect(other.left).toBe(area.left)
})
