import {expect,it} from 'vitest'
import {decode,initial,onMovementArea,tick,upgrade,type Airport} from '../src/simulation/airport'
import {buildHarbor,built,clock,construct,gateIds,orderRunway} from '../src/simulation/infrastructure'
import {place,openGate,roomCount,expand,catalog,type Facility} from '../src/simulation/concourse'
import {allocate,changeStaff,dispatch,purchase,quote,repair,unlock} from '../src/simulation/fleet'
import {collectAway,markTime,returnFromBreak} from '../src/simulation/offline'
function develop(s:Airport){
  if(!s.secondGate)return openGate(s)
  if(s.infrastructure.runway===1)return orderRunway(s,2)
  if(s.level===1)return upgrade(s)
  if(!s.infrastructure.east)return construct(s,'east')
  for(const g of ['A2','A3'] as const)if(!built(s,g))return construct(s,g)
  if(!s.infrastructure.harbor)return buildHarbor(s,'land')
  if(!s.infrastructure.terminalB)return buildHarbor(s,'terminal')
  for(const g of ['B1','B3'] as const)if(!built(s,g))return construct(s,g)
}
function assignExtra(s:Airport){
  const g=gateIds.find(g=>built(s,g)&&!s.fleet.some(a=>a.gate===g))
  if(!g)return false
  const id=s.nextId
  if(purchase(s,'sparrow',id))return dispatch(s,id,g,s.unlocked.includes('pine')?'pine':'greenfield')
  return false
}
it('compares four self-funded airport strategies over two hours',()=>{
  for(const mode of ['staff','commercial','fleet','infrastructure']){
    const s=initial(),rows=[];let payroll=0
    for(let n=1;n<=72000;n++){
      const flights=s.flights;tick(s)
      if(s.flights!==flights)payroll+=s.book.recent.find(e=>e.receipt)!.receipt!.wages
      if(n%50===0){
        if(mode==='staff'){
          for(const r of ['checkin','baggage','ground','engineer'] as const)if(!s.staff[r])changeStaff(s,r,1,0)
        }else if(mode==='commercial'){
          for(const [i,k] of (['cafe','restaurant','lounge','premium'] as const).entries())if(!s.rooms[i])place(s,i,k,0)
        }else if(mode==='fleet'){
          if(s.secondGate&&!s.unlocked.includes('pine'))unlock(s,'pine')
          assignExtra(s)
        }
        develop(s)
        if(mode!=='infrastructure'||s.infrastructure.terminalB)assignExtra(s)
        if(s.infrastructure.terminalB&&mode==='staff'&&!s.harborStaff)allocate(s,'baggage',1,0)
        for(const a of s.fleet){
          if(!a.shop&&a.condition<45)repair(s,a.id)
          if(a.grounded&&!a.shop&&a.gate)a.grounded=false
        }
      }
      if([3000,6000,12000,18000,36000,72000].includes(n)){
        rows.push([n/600,s.cash,s.book.revenue-s.book.expenses,s.flights,s.delivered,s.reputation.score,
          Math.round(s.fleet.reduce((v,a)=>v+a.condition,0)/s.fleet.length),roomCount(s),s.tier,s.infrastructure.terminalB?2:1,payroll,
          Object.entries(s.book.byRoute).map(([k,v])=>k+'='+v).join('/')].join(' | '))
        expect(s.cash).toBeGreaterThanOrEqual(0);expect(decode(structuredClone(s))).not.toBeNull()
      }
    }
    console.info('STRATEGY '+mode+'\n'+rows.join('\n'))
    expect(s.book.revenue-s.book.expenses).toBeGreaterThan(0)
  }
})
it('measures incremental commercial payback and certified airport offline credits',()=>{
  for(const kind of ['cafe','lounge','restaurant','premium'] as Facility[]){
    const s=initial();s.cash=50000;s.tier=2
    const base=quote(s,s.fleet[0]);expect(place(s,0,kind,0)).toBe(true)
    const net=quote(s,s.fleet[0]).net-base.net
    expect(net).toBeGreaterThan(0);console.info('ROI',kind,net,Math.ceil(catalog[kind].cost/net))
  }
  const s=initial(),seen=new Set<number>()
  for(let n=1;n<=80000&&seen.size<3;n++){
    tick(s);if(n%50===0){develop(s);assignExtra(s)}
    const level=s.tier??1
    if(s.flights>2&&!seen.has(level)){
      const away=structuredClone(s);markTime(away,1000);returnFromBreak(away,1000+8*3600000)
      const payout=collectAway(away);expect(payout).toBeGreaterThan(0);expect(collectAway(away)).toBe(0)
      console.info('OFFLINE',level,payout);seen.add(level)
    }
  }
  expect(seen.size).toBe(3)
})
