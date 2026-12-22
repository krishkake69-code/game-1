import {expect,it} from 'vitest'
import {initial,decode,tick} from '../src/simulation/airport'
import {beginBuild} from '../src/simulation/building'
import {purchase,dispatch,atGate,changeStaff,unlock,repairCost,allocate,type Gate,type Model,type Route} from '../src/simulation/fleet'
import {holder} from '../src/simulation/traffic'
import {release,bookVisit,movingVisit} from '../src/simulation/visits'
import {catalog} from '../src/simulation/concourse'
import {depots} from '../src/simulation/logistics'
import {preview} from '../src/ui/projects'

it('grows a fresh airport through timed builds and physical servicing with no cash injections',()=>{
  let s=initial()
  const milestones:number[]=[],passes:number[]=[]
  const jobs=[
    'hall','build-B2','room-A-0-cafe-0','room-A-1-lounge-0','runway','build-east','build-A2','build-A3',
    'harbor-land','harbor-terminal','room-A-2-baggage-0','room-A-3-kiosk-0',
    'sound-bank','sound-pave','runway','crown-crown','crown-terminal','build-C1','build-C2','crown-hall',
    'improve-C1','room-C-0-immigration-0','build-B1','build-B3','room-C-1-duty-0','room-C-2-cafe-0',
    'room-C-3-lounge-0','pier-C','room-C-4-kiosk-0','room-C-5-baggage-0','room-C-6-security-0',
    'sound-heavy','crown-logistics','build-B4','build-C3','build-C4','build-C5','improve-C4','depot-warehouse','depot-hangar'
  ]
  function fly(g:Gate,m:Model,r:Route){
    if(atGate(s,g)||!s.unlocked.includes(r))return
    const id=s.nextId
    if(purchase(s,m,id))expect(dispatch(s,id,g,r)).toBe(true)
  }
  for(let n=1;n<=360000;n++){
    tick(s)
    if(movingVisit(s)&&(holder(s,'main')||holder(s,'sound')))throw Error('Shared taxiway conflict')
    if(n%20)continue
    if(n%3600===0){const loaded=decode(structuredClone(s));expect(loaded).toEqual(s);s=loaded!}
    if((s.tier??1)>milestones.length+1)milestones.push(n/600)
    while(7-s.leagueBest!>passes.length)passes.push(n/600)
    if(s.tier===5&&s.leagueBest===1)break
    for(const a of s.fleet){
      if(a.visit?.stage==='ready')release(s,a.id)
      if(!a.visit&&a.condition<72)bookVisit(s,a.id,repairCost(a))
    }
    const i=s.infrastructure
    if(i.east&&!s.staff.engineer)changeStaff(s,'engineer',1,0)
    if(i.stands.A2)fly('A2','sparrow','greenfield')
    if(i.stands.A3)fly('A3','sparrow','lakeside')
    if((s.tier??1)>=4){
      if(!s.unlocked.includes('azure'))unlock(s,'azure')
      fly('C1','skyline','azure')
      for(const r of ['checkin','baggage'] as const){
        if(!s.staff[r])changeStaff(s,r,1,0)
        if(!s.crownStaff?.[r])allocate(s,r,1,0,'C')
      }
      if(s.cargo?.warehouse)fly('C4','titan','lakeside')
    }
    if(s.construction||!jobs.length)continue
    const key=jobs[0]
    const cost=key.startsWith('room')?catalog[key.split('-')[3] as keyof typeof catalog].cost:
      key==='pier-C'?4800:key.startsWith('depot')?depots[key.split('-')[1] as keyof typeof depots].prices[0]:preview(s,key).price
    if(s.cash>=cost&&n%100===0&&beginBuild(s,key,cost))jobs.shift()
  }
  console.info('Timed airport',milestones.map(t=>t.toFixed(2)).join('/'),passes.map(t=>t.toFixed(2)).join('/'),s.flights,s.reputation.score,jobs[0])
  expect(jobs).toEqual([])
  expect(s.tier).toBe(5)
  expect(s.leagueBest).toBe(1)
  expect(s.cash).toBeGreaterThanOrEqual(0)
},30000)
