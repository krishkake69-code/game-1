import {it,expect} from 'vitest'
import {initial,tick,performOp,upgrade} from '../src/simulation/airport'
import {place,openGate} from '../src/simulation/concourse'
import {acceptEvent} from '../src/simulation/events'
import {markTime,returnFromBreak} from '../src/simulation/offline'
import {acceptContract,nextMission} from '../src/simulation/missions'

it('compares early decisions and an eight-hour return without claiming any bonuses',()=>{
  for(const mode of ['idle','prepare','terminal','cafe','B2']){
    const s=initial()
    if(mode==='prepare')expect(performOp(s,'A1','prep_gate')).toBe(true)
    if(mode==='terminal')expect(upgrade(s)).toBe(true)
    if(mode==='cafe')expect(place(s,0,'cafe',0)).toBe(true)
    let first=0
    for(let n=1;n<=1800;n++){
      tick(s)
      if(n===300)console.info('30s',mode,s.phase,s.onboarding.step)
      if(s.flights&&!first){
        first=n
        if(mode==='B2')expect(openGate(s)).toBe(true)
      }
    }
    expect(first).toBeGreaterThan(0)
    expect(first).toBeLessThan(900)
    markTime(s,1000);returnFromBreak(s,28801000)
    console.info('3m',mode,first/10,s.flights,s.cash,s.book.revenue-s.book.expenses,nextMission(s)?.id,s.offline?.pending)
    expect(s.book.revenue).toBeGreaterThan(s.book.expenses)
  }
})

it('audits an unavailable contract route and charter timing on a fresh airport',()=>{
  const s=initial()
  expect(acceptContract(s,'tourism_coast')).toBe(true)
  for(let i=0;i<1799;i++)tick(s)
  expect(s.missions.activeContract?.progress).toBe(0)
  console.info('late charter',s.phase,acceptEvent(s,'charter'))
  tick(s)
  expect(s.fleet[0].event).toBeUndefined()
})

import {guideStep,shortfall} from '../src/ui/guidance'
import {eligibleOp,OP_ACTIONS} from '../src/simulation/operations'
it('guides the actual live action and quotes only the missing capital',()=>{
  const s=initial()
  for(let t=0;t<680;t++){
    const op=eligibleOp(s,'A1'),hint=guideStep(s,op)
    if(op&&s.onboarding.step<2){
      expect(hint.target).toBe('boost')
      expect(hint.text).toContain(OP_ACTIONS[op].label)
    }else expect(hint.target).not.toBe('boost')
    tick(s)
  }
  expect(guideStep(s,null).target).toBe('buildMenu')
  expect(shortfall(100,3500)).toBe('Need $3,400 more')
  expect(shortfall(3500,3500)).toBe('')
})

import {decode} from '../src/simulation/airport'
import {eventRemaining,eventPreview} from '../src/simulation/events'
import {withdrawContract,claimMission} from '../src/simulation/missions'
it('keeps old v6 window expiry and gives new bookings three full simulation minutes',()=>{
  const s=initial()
  for(let i=0;i<1799;i++)tick(s)
  const old=decode({...structuredClone(s),offer:{kind:'charter',window:0}})!
  expect(eventRemaining(old)).toBe(1)
  expect(eventPreview(s,'charter')?.net).toBe(288)
  expect(acceptEvent(s,'charter')).toBe(true)
  const loaded=decode(structuredClone(s))!
  expect(eventRemaining(loaded)).toBe(1800)
  expect(decode({...s,offer:{...s.offer,start:s.elapsed+1}})).toBeNull()
  tick(old);tick(loaded)
  expect(eventRemaining(old)).toBe(0)
  expect(acceptEvent(loaded,'charter')).toBe(false)
  for(let n=0;n<1799;n++)tick(loaded)
  expect(eventRemaining(loaded)).toBe(0)
  expect(loaded.book.recent.some(e=>e.receipt?.tickets===24*77)).toBe(true)
  expect(acceptEvent(loaded,'charter')).toBe(true)
})
it('can release a stalled contract without paying twice or forfeiting earned rewards',()=>{
  const s=initial()
  acceptContract(s,'tourism_coast')
  expect(withdrawContract(s,'shuttle_greenfield')).toBe(false)
  expect(withdrawContract(s,'tourism_coast')).toBe(true)
  expect(withdrawContract(s,'tourism_coast')).toBe(false)
  expect(s.cash).toBe(10000)
  expect(acceptContract(s,'shuttle_greenfield')).toBe(true)
  for(let n=0;n<3000;n++)tick(s)
  expect(withdrawContract(s,'shuttle_greenfield')).toBe(false)
  expect(acceptContract(s,'shuttle_greenfield')).toBe(false)
  expect(s.cash).toBe(10000+s.book.revenue-s.book.expenses+550)
})
it('surfaces earned café rewards before the third flight, including after reload',()=>{
  const s=initial();place(s,0,'cafe',0)
  expect(nextMission(s)?.id).toBe('b_cafe')
  expect(claimMission(s,'b_cafe')).toBe(true)
  const loaded=decode(structuredClone(s))!
  expect(nextMission(loaded)?.id).toBe('b_departures')
  expect(claimMission(loaded,'b_cafe')).toBe(false)
})

import {returnGoal} from '../src/ui/guidance'
import {collectAway} from '../src/simulation/offline'
it('shows a return goal without consuming cash or moving the offer clock',()=>{
  const s=initial()
  for(let i=0;i<1100;i++)tick(s)
  acceptEvent(s,'charter');place(s,0,'cafe',0)
  markTime(s,1000);returnFromBreak(s,28801000)
  const loaded=decode(structuredClone(s))!,before=structuredClone(loaded)
  expect(returnGoal(loaded)).toContain('$450')
  expect(loaded).toEqual(before)
  expect(eventRemaining(loaded)).toBe(1800)
  expect(collectAway(loaded)).toBe(12000)
  expect(collectAway(loaded)).toBe(0)
  loaded.fleet[0].grounded=true
  expect(returnGoal(loaded)).toContain('Flights → Check grounded aircraft')
})
it('compares recurring opportunities on the same opening and leaves the airborne manifest alone',()=>{
  for(const kind of ['charter','market'] as const){
    const s=initial()
    place(s,0,'cafe',0);place(s,1,'lounge',0)
    const before=structuredClone(s)
    expect(eventPreview(s,kind)?.net).toBe(kind==='charter'?288:190)
    expect(s).toEqual(before)
    expect(acceptEvent(s,kind)).toBe(true)
    expect(s.fleet[0].event).toBeUndefined()
    for(let i=0;i<6000;i++)tick(s)
    console.info('Single booking',kind,s.book.revenue-s.book.expenses,s.flights)
    expect(s.book.revenue-s.book.expenses).toBeGreaterThan(0)
  }
})

it('guides a saved first departure into a real build, upgrade and gate offer',()=>{
  const s=initial()
  expect(guideStep(s,eligibleOp(s,'A1')).text).toContain('Tap the plane')
  expect(performOp(s,'A1','prep_gate')).toBe(true)
  expect(guideStep(s,null).target).toBe('officeOpen')
  for(let i=0;i<800&&!s.flights;i++)tick(s)
  const resumed=decode(JSON.parse(JSON.stringify(s)))!
  expect(resumed.onboarding.pending).toEqual([1,2])
  const net=resumed.book.recent.find(t=>t.receipt)!.amount
  expect(guideStep(resumed,null)).toMatchObject({target:'buildMenu',text:expect.stringContaining('$'+net.toLocaleString('en-US'))})
  expect(place(resumed,0,'kiosk',0)).toBe(true)
  expect(guideStep(resumed,null).target).toBe('details')
  expect(upgrade(resumed)).toBe(true)
  expect(guideStep(resumed,null).target).toBe('gate')
  expect(resumed.onboarding.pending).toEqual([1,2,3,4])
})
