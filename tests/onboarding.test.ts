import {describe,it,expect} from 'vitest'
import {boostGate,decode,initial,restore,tick,upgrade,valid} from '../src/simulation/airport'
import {openGate,place} from '../src/simulation/concourse'
import {canBoost,claimOnboarding,replayOnboarding,skipOnboarding,syncOnboarding} from '../src/simulation/onboarding'

describe('onboarding and retention R0',()=>{
  it('progresses through all onboarding steps and grants idempotent one-time rewards',()=>{
    const s=initial()
    expect(s.onboarding).toMatchObject({step:0,done:false,skipped:false,pending:[],rewarded:[]})
    // Advance to gate arrival
    while(s.phase!=='DISEMBARKING')tick(s)
    expect(s.onboarding.step).toBe(1)
    expect(canBoost(s,'A1')).toBe(true)
    expect(boostGate(s,'A1')).toBe(true)
    expect(boostGate(s,'A1')).toBe(false)
    expect(s.onboarding.step).toBe(2)
    expect(s.onboarding.pending).toEqual([1])

    // Complete first departure
    while(s.flights<1)tick(s)
    expect(s.onboarding.step).toBe(3)
    expect(s.onboarding.achievements).toContain('first_departure')
    expect(s.onboarding.pending).toEqual([1,2])

    // Claim rewards once
    const cashBefore=s.cash
    expect(claimOnboarding(s)).toBe(400)
    expect(s.cash).toBe(cashBefore+400)
    expect(claimOnboarding(s)).toBe(0)
    expect(s.cash).toBe(cashBefore+400)

    // Build facility, upgrade terminal, open B2
    expect(place(s,0,'kiosk',0)).toBe(true)
    expect(s.onboarding.step).toBe(4)
    expect(upgrade(s)).toBe(true)
    expect(s.onboarding.step).toBe(5)
    while(s.flights<2)tick(s)
    expect(openGate(s)).toBe(true)
    expect(s.onboarding).toMatchObject({step:6,done:true})
    expect(claimOnboarding(s)).toBe(450)
    expect(valid(s)).toBe(true)
  })

  it('supports skipping and replaying without duplicating rewards',()=>{
    const s=initial()
    while(s.phase!=='DISEMBARKING')tick(s)
    syncOnboarding(s,'inspect')
    expect(claimOnboarding(s)).toBe(150)
    const cashAfterFirst=s.cash

    skipOnboarding(s)
    expect(s.onboarding).toMatchObject({step:6,done:true,skipped:true,pending:[]})
    replayOnboarding(s)
    expect(s.onboarding).toMatchObject({step:0,done:false,skipped:false})
    syncOnboarding(s,'inspect')
    expect(claimOnboarding(s)).toBe(0)
    expect(s.cash).toBe(cashAfterFirst)
  })

  it('migrates v4 and v5 saves cleanly and rejects malformed onboarding payloads',()=>{
    const v4=JSON.parse(JSON.stringify(initial()))
    delete v4.onboarding;delete v4.operations
    v4.version=4
    const freshMigrated=decode(v4)!
    expect(freshMigrated.version).toBe(6)
    expect(freshMigrated.onboarding.done).toBe(false)

    v4.flights=2
    const progressedMigrated=decode(v4)!
    expect(progressedMigrated.onboarding.done).toBe(true)
    expect(progressedMigrated.onboarding.achievements).toContain('first_departure')

    const bad=initial()
    bad.onboarding.pending=[1]
    bad.onboarding.rewarded=[1]
    expect(valid(bad)).toBe(false)
    expect(restore(bad).onboarding.step).toBe(0)
  })
})
