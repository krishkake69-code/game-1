import {describe,it,expect} from 'vitest'
import {decode,initial,restore,tick,upgrade,valid} from '../src/simulation/airport'
import {openGate,place} from '../src/simulation/concourse'
import {changeStaff,dispatch,purchase,unlock} from '../src/simulation/fleet'
import {acceptContract,claimMission,CONTRACTS,MISSIONS} from '../src/simulation/missions'
import {satisfaction} from '../src/simulation/satisfaction'

describe('missions, contracts, satisfaction and strategy R1B/R1C',()=>{
  it('defines 15+ distinct missions and prevents duplicate reward claims',()=>{
    expect(MISSIONS.length).toBeGreaterThanOrEqual(15)
    const s=initial()
    expect(claimMission(s,'b_departures')).toBe(false)
    while(s.flights<3)tick(s)
    const cash=s.cash
    expect(claimMission(s,'b_departures')).toBe(true)
    expect(s.cash).toBe(cash+400)
    expect(claimMission(s,'b_departures')).toBe(false)
    expect(s.cash).toBe(cash+400)
  })

  it('tracks accepted contracts through flight settlement and rejects concurrent/malformed contracts',()=>{
    const s=initial()
    expect(acceptContract(s,'shuttle_greenfield')).toBe(true)
    expect(acceptContract(s,'charter_pax')).toBe(false)
    const before=s.cash
    while(s.flights<3)tick(s)
    expect(s.missions.completedContracts).toContain('shuttle_greenfield')
    expect(s.missions.activeContract).toBeNull()
    expect(s.cash).toBeGreaterThanOrEqual(before+3*1250+CONTRACTS[0].reward)
    expect(acceptContract(s,'shuttle_greenfield')).toBe(false)

    const copy=decode(JSON.parse(JSON.stringify(s)))!
    expect(valid(copy)).toBe(true)
    const bad=initial() as unknown as {missions:unknown}
    bad.missions={claimed:['b_departures','b_departures'],activeContract:null,completedContracts:[]}
    expect(valid(bad)).toBe(false)
    expect(restore(bad).missions.claimed).toEqual([])
  })

  it('computes passenger satisfaction from real terminal and fleet state',()=>{
    const s=initial()
    const base=satisfaction(s)
    place(s,0,'cafe',0)
    upgrade(s)
    const improved=satisfaction(s)
    expect(improved.score).toBeGreaterThan(base.score)
    expect(improved.summary).toContain('café')
  })

  it('keeps four distinct 20-minute economic strategies viable',()=>{
    function runStrategy(name:'staff'|'commercial'|'fleet'|'route'){
      const s=initial()
      for(let i=1;i<=12000;i++){
        tick(s)
        if(i%10)continue
        if(name==='staff'){
          if(s.level===1&&s.cash>=3500)upgrade(s)
          if(s.staff.checkin<2)changeStaff(s,'checkin',1,s.staff.checkin)
          if(s.staff.baggage<2)changeStaff(s,'baggage',1,s.staff.baggage)
        }else if(name==='commercial'){
          if(!s.rooms[0])place(s,0,'cafe',0)
          if(!s.rooms[1])place(s,1,'lounge',0)
        }else if(name==='fleet'){
          if(!s.secondGate)openGate(s)
        }else if(name==='route'){
          if(!s.unlocked.includes('lakeside'))unlock(s,'lakeside')
          if(!s.unlocked.includes('coast'))unlock(s,'coast')
          if(s.fleet.length===1&&purchase(s,'falcon',s.nextId)){
            const old=s.fleet[0];old.grounded=true
          }
          const falcon=s.fleet.find(a=>a.model==='falcon')
          if(falcon&&!falcon.gate&&s.fleet[0].gate==='A1'&&s.phase==='DEPARTED')dispatch(s,1,null,'greenfield')
          if(falcon&&!falcon.gate&&!s.fleet.some(a=>a.gate==='A1'))dispatch(s,falcon.id,'A1','coast')
        }
      }
      return {name,profit:s.book.revenue-s.book.expenses,flights:s.flights,pax:s.delivered}
    }
    const results=(['staff','commercial','fleet','route'] as const).map(runStrategy)
    for(const r of results){
      expect(r.profit).toBeGreaterThan(10000)
      expect(r.flights).toBeGreaterThan(5)
    }
    console.info('R1C strategy comparison (20 min)',results)
  })
})
