import {orderRunway,runwayLevel} from '../src/simulation/infrastructure'
import {describe,it,expect} from 'vitest'
import {initial,restore,tick,valid} from '../src/simulation/airport'
import {openGate} from '../src/simulation/concourse'
import {active,atGate,dispatch,manifest,purchase,quote,sell,unlock} from '../src/simulation/fleet'
describe('fleet ownership and accounting',()=>{
  it('rejects a replayed purchase, missing capital and unavailable infrastructure',()=>{
    const s=initial()
    expect(purchase(s,'sparrow',2)).toBe(true);expect(purchase(s,'sparrow',2)).toBe(false)
    expect(s.cash).toBe(2000);expect(purchase(s,'falcon',3)).toBe(false)
    s.cash=700000;expect(purchase(s,'atlas',3)).toBe(false)
    expect(sell(s,2)).toBe(true);expect(sell(s,2)).toBe(false);expect(sell(s,1)).toBe(false)
  })
  it('assigns an idle airframe only to a free compatible stand and unlocked route',()=>{
    const s=initial();s.cash=100000;s.flights=4
    expect(unlock(s,'coast')).toBe(true);expect(unlock(s,'coast')).toBe(false)
    expect(purchase(s,'falcon',2)).toBe(true);expect(dispatch(s,2,'B2','coast')).toBe(false)
    expect(dispatch(s,1,null,'greenfield')).toBe(false);expect(dispatch(s,2,'A1','coast')).toBe(false)
    expect(openGate(s)).toBe(true);expect(dispatch(s,3,null,'lakeside')).toBe(true)
    expect(dispatch(s,2,'B2','aurora')).toBe(false);expect(dispatch(s,2,'B2','coast')).toBe(true)
    expect(atGate(s,'B2')?.id).toBe(2);expect(manifest(s.fleet[1])).toBe(48)
    expect(sell(s,2)).toBe(false);expect(valid(s)).toBe(true)
    s.level=2;expect(purchase(s,'skyline',4)).toBe(true);s.level=1
    expect(dispatch(s,4,'B2','coast')).toBe(false)
  })
  it('settles one itemized receipt and resumes without double credit',()=>{
    const s=initial(),r=quote(s,s.fleet[0])
    expect(r).toMatchObject({tickets:1560,service:144,commercial:96,fuel:160,expenses:540,revenue:1800,net:1260})
    s.phase='TAKEOFF';s.ticks=79;tick(s)
    const copy=restore(JSON.parse(JSON.stringify(s)));tick(copy)
    expect(copy.cash).toBe(11260);expect(copy.book.recent.length).toBe(1)
    expect(copy.book.byRoute.greenfield).toBe(1260);expect(copy.fleet[0].profit).toBe(1260)
  })
  it('upgrades a v2 two-gate save without inventing historical profit',()=>{
    const old={version:2,level:2,cash:6170,flights:15,phase:'BOARDING',ticks:57,rooms:Array(8).fill(null),pier:true,secondGate:true,secondary:{phase:'LANDING',ticks:30},grants:2}
    const s=restore(old);expect(s).toMatchObject({...old,version:6,delivered:360})
    expect(s.onboarding.done).toBe(true)
    expect(s.fleet.length).toBe(2);expect(s.book.revenue).toBe(0);expect(valid(s)).toBe(true)
    for(const bad of [null,{...s,fleet:[null]},{...s,book:{}},{...s,staff:{}},{...s,unlocked:[]}])expect(restore(bad)).toEqual(initial())
  })
})

import {changeStaff,compatible,models,repair,repairCost,routes,type Model,type Route} from '../src/simulation/fleet'
import {onMovementArea,upgrade} from '../src/simulation/airport'
import {claim,expand,place} from '../src/simulation/concourse'
describe('crew and engineering',()=>{
  it('enforces roster limits and charges hired workers only on dispatched rotations',()=>{
    const s=initial(),a=s.fleet[0]
    for(const role of ['checkin','baggage','ground','engineer'] as const){
      expect(changeStaff(s,role,1,0)).toBe(true);expect(changeStaff(s,role,1,0)).toBe(false)
    }
    expect(quote(s,a).wages).toBe(96);s.phase='DEPARTED';s.ticks=24;tick(s)
    expect(quote(s,a).wages).toBe(236);expect(changeStaff(s,'checkin',-1,1)).toBe(true)
    s.phase='BOARDING';s.ticks=0;tick(s);expect(s.ticks).toBe(2)
    s.phase='DISEMBARKING';s.ticks=0;tick(s);expect(s.ticks).toBe(2)
    s.phase='SERVICING';s.ticks=0;tick(s);expect(s.ticks).toBe(2)
    s.phase='TAKEOFF';s.ticks=79;tick(s);expect(a.condition).toBe(98)
    expect(quote(s,a).wages).toBe(236)
    s.cash=0;expect(changeStaff(s,'engineer',1,1)).toBe(false)
  })
  it('queues maintenance through landing, bills once, persists the clock and restores condition',()=>{
    const s=initial(),a=s.fleet[0];a.condition=40
    const balance=s.cash,cost=repairCost(a);expect(repair(s,1)).toBe(true);expect(repair(s,1)).toBe(false)
    expect(s.cash).toBe(balance-cost);expect(s.book.expenses).toBe(cost);expect(dispatch(s,1,null,'greenfield')).toBe(false)
    const scheduled=a.shop;tick(s);expect(a.shop).toBe(scheduled)
    s.phase='TAKEOFF';s.ticks=79;tick(s);tick(s);expect(a.shop).toBe(scheduled-1)
    const copy=restore(JSON.parse(JSON.stringify(s))),paid=copy.cash
    for(let i=0;i<scheduled+40;i++)tick(copy)
    expect(copy.cash).toBe(paid);expect(copy.fleet[0]).toMatchObject({condition:100,shop:0,grounded:true})
    expect(copy.phase).toBe('DEPARTED');expect(dispatch(copy,1,'A1','greenfield')).toBe(true)
  })
  it('keeps the founding service recoverable at zero cash and zero condition',()=>{
    const s=initial();s.cash=0;s.fleet[0].condition=0;s.phase='DEPARTED';s.fleet[0].grounded=true
    expect(dispatch(s,1,'A1','greenfield')).toBe(true)
    for(let i=0;i<900;i++)tick(s)
    expect(s.cash).toBeGreaterThan(0);expect(s.flights).toBe(1)
  })
  it('checks every compatible model/route at maximum wear and full staff',()=>{
    const s=initial(),a=s.fleet[0];let pairs=0,min=Infinity
    a.condition=0;a.crew={ground:3,engineer:3,baggage:3,checkin:3}
    for(const m of Object.keys(models) as Model[])for(const r of Object.keys(routes) as Route[]){
      if(!compatible(m,r))continue
      const q=quote(s,{...a,model:m,route:r});min=Math.min(min,q.net);pairs++
      expect(q.net).toBeGreaterThan(0);expect(q.net).toBe(q.revenue-q.expenses)
    }
    console.info('Worst-condition route sweep',{pairs,minimumNet:min})
  })
})
describe('deterministic progression playthrough',()=>{
  it('funds the fleet ladder from a fresh airport while keeping both gates safe',()=>{
    const s=initial(),hit:Record<string,number>={},ladder:[Model,Route][]=[['falcon','coast'],['skyline','metro'],['horizon','aurora'],['atlas','meridian']]
    let stage=0,deploy=0,first=0
    place(s,0,'cafe',0);claim(s);upgrade(s)
    const started=performance.now()
    for(let i=1;i<=500000;i++){
      tick(s)
      if(!first&&s.flights)first=i
      if(onMovementArea(s)&&onMovementArea(s.secondary))throw Error('Runway conflict')
      if(i%10)continue
      claim(s)
      if(!s.secondGate){if(openGate(s))hit.gate=i/10;continue}
      if(!s.rooms[1]){place(s,1,'kiosk',0);continue}
      if(stage>0&&!s.pier){if(expand(s))hit.pier=i/10;continue}
      if(stage===ladder.length){if(s.fleet.find(a=>a.id===deploy)!.flights>=4)break;continue}
      const [m,r]=ladder[stage]
      if(!s.unlocked.includes(r)){unlock(s,r);continue}
      if(runwayLevel(s)<models[m].grade){orderRunway(s,models[m].grade);continue}
      const plane=s.fleet.find(a=>a.model===m)
      if(!plane){purchase(s,m,s.nextId);continue}
      const old=atGate(s,'B2')
      if(old){old.grounded=true;if(!active(s,old))dispatch(s,old.id,null,old.route);continue}
      expect(dispatch(s,plane.id,'B2',r)).toBe(true)
      hit[m]=i/10;deploy=plane.id;stage++
    }
    const ms=performance.now()-started
    expect(stage).toBe(4);expect(s.fleet.find(a=>a.id===deploy)!.flights).toBeGreaterThanOrEqual(4)
    expect(s.book.recent.length).toBeLessThanOrEqual(40);expect(valid(s)).toBe(true)
    console.info('Fleet playthrough',{firstPayout:first/10,secondsToDeploy:hit,ticks:s.elapsed,flights:s.flights,ms:Math.round(ms),saveBytes:JSON.stringify(s).length})
  })
})

import {settle,suspendRoute} from '../src/simulation/fleet'
it('makes receipt posting idempotent across serialization even before phase advancement',()=>{
  const s=initial();s.phase='TAKEOFF'
  expect(settle(s,s.fleet[0])).toBe(true)
  const copy=restore(JSON.parse(JSON.stringify(s)));expect(settle(copy,copy.fleet[0])).toBe(false)
  expect(copy.cash).toBe(11260);expect(copy.book.recent.length).toBe(1)
})
it('finishes an active flight on a suspended route and resumes dispatch on request',()=>{
  const s=initial();expect(suspendRoute(s,'greenfield',true)).toBe(true)
  for(let i=0;i<1600;i++)tick(s)
  expect(s.flights).toBe(1);expect(s.phase).toBe('DEPARTED')
  expect(suspendRoute(s,'greenfield',false)).toBe(true)
  for(let i=0;i<800;i++)tick(s)
  expect(s.flights).toBe(2)
})

it('uses passenger demand and seats to determine real boarding work',()=>{
  const s=initial(),a=s.fleet[0];a.model='falcon'
  s.phase='BOARDING';s.ticks=0
  for(let i=0;i<239;i++)tick(s)
  expect(s.phase).toBe('BOARDING');tick(s);expect(s.phase).toBe('PUSHBACK')
})
it('preserves the last flight trend through non-flight treasury activity',()=>{
  const s=initial();s.phase='TAKEOFF';s.ticks=79;tick(s)
  for(let i=0;i<10;i++){changeStaff(s,'baggage',1,0);changeStaff(s,'baggage',-1,1)}
  expect(s.book.trend).toEqual([{route:'greenfield',net:1260}])
})

it('operates two gates for 24 simulated hours across repeated save boundaries',()=>{
  let s=initial()
  s.flights=1;openGate(s);s.fleet[1].model='falcon'
  const started=performance.now()
  for(let i=1;i<=864000;i++){
    tick(s)
    if(onMovementArea(s)&&onMovementArea(s.secondary))throw Error('Overlapping runway reservations')
    if(i%36000===0){
      expect(valid(s)).toBe(true)
      s=restore(JSON.parse(JSON.stringify(s)))
    }
  }
  expect(s.fleet.every(a=>a.flights>500)).toBe(true)
  expect(s.flights).toBe(1+s.fleet[0].flights+s.fleet[1].flights)
  expect(s.book.recent).toHaveLength(40);expect(s.book.trend).toHaveLength(12)
  expect(s.cash).toBe(10000-6600+s.book.revenue-s.book.expenses)
  console.info('24-hour soak',{ticks:s.elapsed,departures:s.flights-1,ms:Math.round(performance.now()-started)})
})
