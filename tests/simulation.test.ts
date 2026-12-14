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
    for(const bad of [null,{}, {...initial(),cash:-1},{...initial(),ticks:999},{...initial(),phase:'x'},{...initial(),version:2}])expect(valid(bad)).toBe(false)
    vi.stubGlobal('localStorage',{getItem:()=>'{'});expect(load()).toEqual(initial())
  })
  it('round trips and recovers from denied storage',()=>{
    let value='';vi.stubGlobal('localStorage',{getItem:()=>value,setItem:(_:string,v:string)=>value=v})
    const s=initial();upgrade(s);tick(s);expect(save(s)).toBe(true);expect(load()).toEqual(s)
    vi.stubGlobal('localStorage',{});expect(save(s)).toBe(false);expect(load()).toEqual(initial())
  })
})
