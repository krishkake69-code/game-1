import {describe,expect,it,vi,afterEach} from 'vitest'
import {initial,phases,tick,upgrade,valid,passengers,PAYOUT,UPGRADE} from '../src/simulation/airport'
import {load,save} from '../src/platform/save'
function flight(level:1|2=1){
  const s=initial();s.level=level
  const seen=new Set<string>();let ticks=0
  do{seen.add(s.phase);tick(s);ticks++;if(ticks>2000)throw Error('stuck')}while(s.flights===0 || s.phase!=='APPROACH')
  return {s,ticks,seen}
}
describe('airfield operations',()=>{
  it('completes every state in order and settles one manifest',()=>{
    const {s,seen}=flight();expect([...seen]).toEqual(phases);expect(s.cash).toBe(10000+PAYOUT);expect(s.flights).toBe(1);expect(passengers(s)).toBe(24)
  })
  it('halves time for both groups of 24',()=>expect(flight().ticks-flight(2).ticks).toBe(120))
  it('charges exactly once and rejects insufficient funds',()=>{
    const s=initial();s.cash=100;expect(upgrade(s)).toBe(false);expect(s.cash).toBe(100)
    s.cash=10000;expect(upgrade(s)).toBe(true);expect(upgrade(s)).toBe(false);expect(s.cash).toBe(10000-UPGRADE)
  })
  it('resumes deterministically from a mid-flight save',()=>{
    const s=initial();for(let i=0;i<250;i++)tick(s)
    const copy=JSON.parse(JSON.stringify(s));for(let i=0;i<1600;i++){tick(s);tick(copy);expect(valid(s)).toBe(true)}
    expect(copy).toEqual(s)
  })
})
describe('local persistence',()=>{
  afterEach(()=>vi.unstubAllGlobals())
  it('rejects malformed data, invalid clocks and unknown versions',()=>{
    for(const bad of [null,{}, {...initial(),cash:-1},{...initial(),ticks:999},{...initial(),phase:'x'},{...initial(),version:99}])expect(valid(bad)).toBe(false)
    vi.stubGlobal('localStorage',{getItem:()=>'{'});expect(load()).toEqual(initial())
  })
  it('round trips and recovers from denied storage',()=>{
    let value='';vi.stubGlobal('localStorage',{getItem:()=>value,setItem:(_:string,v:string)=>value=v})
    const s=initial();upgrade(s);tick(s);expect(save(s)).toBe(true);expect(load()).toEqual(s)
    vi.stubGlobal('localStorage',{});expect(save(s)).toBe(false);expect(load()).toEqual(initial())
  })
})

import {availableBays,catalog,claim,expand,goals,moveRoom,openGate,place,remove} from '../src/simulation/concourse'
import {onMovementArea,restore,settlement} from '../src/simulation/airport'
import {taxiRoute} from '../src/simulation/taxiway'

describe('concourse development',()=>{
  it('validates footprints, rotations, ownership and funds before charging',()=>{
    const s=initial()
    for(const i of [-1,4,8,0.5])expect(place(s,i,'kiosk',0)).toBe(false)
    expect(place(s,0,'cafe',4)).toBe(false);expect(s.cash).toBe(10000)
    expect(place(s,0,'cafe',3)).toBe(true);expect(place(s,0,'cafe',0)).toBe(false)
    expect(s.cash).toBe(7600);s.cash=100;expect(place(s,1,'lounge',0)).toBe(false)
    expect(settlement(s)).toBe(PAYOUT+320)
    expect(moveRoom(s,0,4)).toBe(false);expect(moveRoom(s,0,1)).toBe(true)
    expect(s.rooms[1]).toEqual({kind:'cafe',turn:3});expect(s.cash).toBe(100)
    expect(remove(s,1)).toBe(true);expect(remove(s,1)).toBe(false)
    expect(s.cash).toBe(1300);expect(settlement(s)).toBe(PAYOUT)
  })
  it('opens four new bays only after two facilities and one paid expansion',()=>{
    const s=initial();expect(expand(s)).toBe(false)
    place(s,1,'kiosk',1);place(s,2,'baggage',2)
    expect(expand(s)).toBe(true);expect(expand(s)).toBe(false);expect(availableBays(s)).toBe(8)
    expect(place(s,7,'kiosk',1)).toBe(true);expect(valid(s)).toBe(true)
  })
  it('modifies the relevant service phase and credits the advertised flight value',()=>{
    const s=initial();s.phase='BOARDING';place(s,0,'kiosk',0);tick(s);expect(s.ticks).toBe(2)
    s.phase='DISEMBARKING';tick(s);expect(s.ticks).toBe(3)
    place(s,1,'lounge',1);s.phase='TAKEOFF';s.ticks=79;const before=s.cash;tick(s)
    expect(s.cash-before).toBe(PAYOUT+440)
  })
  it('makes every grant reachable and prevents duplicate redemption',()=>{
    const s=initial();place(s,0,'cafe',0)
    expect(claim(s)).toBe(true);expect(claim(s)).toBe(false);expect(s.cash).toBe(10000-catalog.cafe.cost+600)
    let rotations=0
    for(;rotations<50&&s.grants<goals.length;rotations++){
      const before=s.flights
      for(let i=0;i<2000&&s.flights===before;i++)tick(s)
      expect(s.flights).toBeGreaterThan(before)
      claim(s);openGate(s)
      for(let i=1;i<availableBays(s)&&s.rooms.filter(Boolean).length<6;i++)
        if(s.secondGate)place(s,i,'kiosk',0)
      expand(s);claim(s)
    }
    expect(s.grants).toBe(5);expect(claim(s)).toBe(false);expect(rotations).toBeLessThan(30)
  })
  it('serializes runway access and both gates continue completing flights',()=>{
    const s=initial();expect(openGate(s)).toBe(false);s.flights=1
    expect(openGate(s)).toBe(true);expect(openGate(s)).toBe(false)
    const payouts=[0,0]
    for(let i=0;i<30000;i++){
      const before=[s.phase,s.secondary.phase];tick(s)
      if(before[0]==='TAKEOFF'&&s.phase==='DEPARTED')payouts[0]++
      if(before[1]==='TAKEOFF'&&s.secondary.phase==='DEPARTED')payouts[1]++
      if(onMovementArea(s)&&onMovementArea(s.secondary))throw Error('Runway conflict')
    }
    expect(Math.min(...payouts)).toBeGreaterThan(10);expect(s.flights).toBe(1+payouts[0]+payouts[1]);expect(valid(s)).toBe(true)
  })
  it('keeps a service lane assigned to one active manifest',()=>{
    const s=initial();s.secondGate=true;s.phase='BOARDING';s.ticks=5
    s.secondary={phase:'BOARDING',ticks:2};tick(s)
    expect(s.ticks).toBe(6);expect(s.secondary.ticks).toBe(2)
  })
  it('finds connected taxi routes and terminates on unreachable destinations',()=>{
    expect(taxiRoute('eastRunway','A1').at(-1)).toEqual([0,.16,-3.7])
    expect(taxiRoute('westRunway','B2').at(-1)).toEqual([-14,.16,-3.7])
    expect(taxiRoute('eastRunway','B2')).toEqual([]);expect(taxiRoute('closed','A1')).toEqual([])
  })
  it('migrates mid-flight v1 progress and rejects corrupted v2 layouts',()=>{
    const legacy={version:1,level:2,cash:8490,flights:3,phase:'BOARDING',ticks:13}
    const s=restore(legacy);expect(valid(s)).toBe(true);expect(s).toMatchObject({...legacy,version:5})
    expect(s.onboarding.done).toBe(true)
    place(s,0,'lounge',3);expect(restore(JSON.parse(JSON.stringify(s)))).toEqual(s)
    expect(valid({...s,rooms:s.rooms.slice(2)})).toBe(false)
    s.rooms[7]={kind:'cafe',turn:0};expect(valid(s)).toBe(false)
  })
})

it('recovers the previous validated snapshot when the primary save is truncated',()=>{
  const data=new Map<string,string>()
  vi.stubGlobal('localStorage',{getItem:(key:string)=>data.get(key)??null,setItem:(k:string,v:string)=>data.set(k,v)})
  try{
    const s=initial();s.cash=7300;save(s);tick(s);save(s)
    data.set('airport-billionaire.v1','{"version":')
    const previous=load();expect(previous.cash).toBe(7300);expect(previous.ticks).toBe(0)
    expect(save(previous)).toBe(true);expect(load()).toEqual(previous)
  }finally{vi.unstubAllGlobals()}
})
