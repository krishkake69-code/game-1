import {describe,it,expect} from 'vitest'
import {decode,initial,onMovementArea,performOp,restore,tick,valid} from '../src/simulation/airport'
import {eligibleOp,hasGatePrep} from '../src/simulation/operations'

describe('active airport operations R1A',()=>{
  it('enforces phase eligibility, improves processing and prevents per-cycle reuse across reloads',()=>{
    const s=initial()
    expect(eligibleOp(s,'A1')).toBe('prep_gate')
    expect(performOp(s,'A1','expedite_baggage')).toBe(false)
    expect(performOp(s,'A1','prep_gate')).toBe(true)
    expect(hasGatePrep(s,'A1')).toBe(true)
    expect(performOp(s,'A1','prep_gate')).toBe(false)

    // Survives save/reload without allowing repeat
    const copy=decode(JSON.parse(JSON.stringify(s)))!
    expect(copy.version).toBe(6)
    expect(performOp(copy,'A1','prep_gate')).toBe(false)

    // Gate prep boosts disembarking rate by +1
    while(copy.phase!=='DISEMBARKING')tick(copy)
    const t0=copy.ticks
    tick(copy)
    expect(copy.ticks-t0).toBe(2) // level 1 (1) + prep_gate (1) = 2
    expect(eligibleOp(copy,'A1')).toBe('expedite_baggage')
    expect(performOp(copy,'A1','expedite_baggage')).toBe(true)
    expect(performOp(copy,'A1','expedite_baggage')).toBe(false)

    // Boarding action never bypasses movement-area exclusion
    while((copy.phase as string)!=='BOARDING')tick(copy)
    expect(performOp(copy,'A1','prioritize_boarding')).toBe(true)
    expect(onMovementArea(copy)).toBe(false)
    expect(valid(copy)).toBe(true)
  })

  it('rejects malformed operations payloads',()=>{
    const bad=initial() as unknown as {operations:unknown}
    bad.operations={used:{X9:{prep_gate:1}}}
    expect(valid(bad)).toBe(false)
    expect(restore(bad).operations.used).toEqual({})
  })
})
