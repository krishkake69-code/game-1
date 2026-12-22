import {expect,it} from 'vitest'
import {decode,initial,upgrade} from '../src/simulation/airport'
import {construct} from '../src/simulation/infrastructure'
import {openGate} from '../src/simulation/concourse'
import {choices,confirmPlan,planeStatus} from '../src/ui/planes'
import {worldActions} from '../src/ui/worldActions'

function airport(){
  const s=initial()
  s.cash=150000;s.flights=1
  upgrade(s);openGate(s);construct(s,'east');construct(s,'A2')
  s.onboarding.done=true;s.onboarding.pending=[]
  return s
}
it('suggests only unlocked, active routes and free compatible gates',()=>{
  const s=airport()
  expect(choices(s,'atlas')).toEqual([])
  expect(choices(s,'titan')).toEqual([])
  expect(choices(s,'sparrow').map(p=>p.gate)).toEqual(['A2','A2'])
  const id=s.nextId,plan=choices(s,'sparrow')[0],cash=s.cash
  s.suspended.push(plan.route)
  expect(confirmPlan(s,'sparrow',id,true,plan)).toBe(false)
  expect(s.cash).toBe(cash)
  s.suspended=[]
  expect(confirmPlan(s,'sparrow',id,true,plan)).toBe(true)
  expect(s.fleet.at(-1)).toMatchObject({...plan,grounded:false})
  expect(confirmPlan(s,'sparrow',id,true,plan)).toBe(false)
  expect(confirmPlan(s,'sparrow',s.nextId,true,plan)).toBe(false)
  expect(s.cash).toBe(cash-8000)
  expect(worldActions(s).some(a=>a.key==='shop')).toBe(false)
})
it('assigns a stored plane without charging twice or moving another plane',()=>{
  const s=airport(),id=s.nextId
  expect(confirmPlan(s,'sparrow',id,true)).toBe(true)
  const cash=s.cash,a=s.fleet.at(-1)!
  expect(planeStatus(s,a)).toBe('In hangar')
  expect(worldActions(s).find(v=>v.key==='assign')).toMatchObject({tail:id,gate:'A2'})
  const plan=choices(s,'sparrow')[0]
  expect(confirmPlan(s,'sparrow',id,false,plan)).toBe(true)
  expect(planeStatus(s,a)).toBe('Ready')
  expect(s.cash).toBe(cash)
  expect(s.fleet[0].gate).toBe('A1')
})
it('restores guided dispatch and refuses the same purchase after reload',()=>{
  const s=airport(),plan=choices(s,'falcon','A2')[0],id=s.nextId
  expect(confirmPlan(s,'falcon',id,true,plan)).toBe(true)
  const restored=decode(JSON.parse(JSON.stringify(s)))!
  expect(restored.fleet.at(-1)).toMatchObject({...plan,grounded:false})
  expect(confirmPlan(restored,'falcon',id,true,plan)).toBe(false)
  expect(restored.cash).toBe(s.cash)
  expect(restored.book.recent).toEqual(s.book.recent)
})
