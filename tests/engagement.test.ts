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
