import {expect,it} from 'vitest'
import {initial,decode} from '../src/simulation/airport'
import {recordAchievements,achievementIds} from '../src/simulation/achievements'

it('extends a v6 award collection, retaining earned titles after a sale or reload',()=>{
  const s=initial();s.flights=5;s.onboarding.achievements=['first_departure']
  s.staff.checkin=2;recordAchievements(s);s.staff.checkin=0
  const restored=decode(JSON.parse(JSON.stringify(s)))!
  recordAchievements(restored)
  expect(achievementIds).toHaveLength(21)
  expect(restored.onboarding.achievements).toEqual(['first_departure','local_regular','staffed'])
  expect(restored.cash).toBe(10000)
})

import {collectAway,markTime,MAX_AWAY,overnightRate,returnFromBreak} from '../src/simulation/offline'
import {tick} from '../src/simulation/airport'
it('caps offline settlements using observed profit and rejects replay and backward time',()=>{
  const s=initial()
  for(let i=0;i<36000;i++)tick(s)
  const rate=overnightRate(s),now=1730000000000,cash=s.cash,clock=s.ticks
  expect(rate).toBeGreaterThan(0);expect(Math.floor(rate*3600)).toBeLessThanOrEqual((s.book.revenue-s.book.expenses)/2)
  markTime(s,now);returnFromBreak(s,now+24*3600000)
  const restored=decode(JSON.parse(JSON.stringify(s)))!
  expect(collectAway(restored)).toBe(Math.floor(MAX_AWAY*rate))
  returnFromBreak(restored,now);returnFromBreak(restored,now+24*3600000)
  expect(collectAway(restored)).toBe(0);expect(restored.cash).toBe(cash+Math.floor(MAX_AWAY*rate));expect(restored.ticks).toBe(clock)
  console.info('Offline balance: 1h observed profit, capped 8h credit',s.book.revenue-s.book.expenses,Math.floor(MAX_AWAY*rate))
  restored.fleet[0].grounded=true;expect(overnightRate(restored)).toBe(0)
  expect(decode({...s,offline:{anchor:-1,pending:Infinity}})?.cash).toBe(cash)
})

import {acceptEvent,dispatchEvent,eventWindow} from '../src/simulation/events'
import {manifest,quote} from '../src/simulation/fleet'
it('reserves one event per window and pays charter fares only on eligible dispatches',()=>{
  const s=initial(),a=s.fleet[0],base=quote(s,a)
  expect(acceptEvent(s,'market')).toBe(false);expect(acceptEvent(s,'charter')).toBe(true)
  expect(acceptEvent(s,'charter')).toBe(false);expect(quote(s,a)).toEqual(base)
  for(let i=0;i<1800;i++)tick(s)
  expect(eventWindow(s)).toBe(1)
  expect(s.book.recent.some(e=>e.receipt?.tickets===base.tickets+12*base.pax)).toBe(true)
  expect(decode(JSON.parse(JSON.stringify(s)))).toEqual(s)
  dispatchEvent(s,a);expect(a.event).toBeUndefined()
})
it('caps festival manifests at aircraft capacity and needs actual facilities for commercial spending',()=>{
  const s=initial(),a=s.fleet[0]
  expect(acceptEvent(s,'demand')).toBe(false)
  a.model='skyline';expect(acceptEvent(s,'demand')).toBe(true);dispatchEvent(s,a)
  expect(manifest(a)).toBe(60)
  s.elapsed=1800;s.rooms[0]={kind:'cafe',turn:0};expect(acceptEvent(s,'market')).toBe(true);dispatchEvent(s,a)
  expect(quote(s,a).cafe).toBe(800);s.rooms[0]=null;expect(quote(s,a).cafe).toBe(0)
})

import {vi} from 'vitest'
import {load,save,KEY} from '../src/platform/save'
import {playtest} from '../src/platform/playtest'
it('migrates a timestamp-free v6 save without inventing time away and rejects a stale tab writer',()=>{
  const data=new Map<string,string>([[KEY,JSON.stringify(initial())]])
  vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)})
  try{
    const a=load(),b=load();returnFromBreak(a,1_000_000);expect(a.offline?.pending).toBe(0)
    expect(save(a)).toBe(true);b.cash++;expect(save(b)).toBe(false)
    expect(load()).toEqual(a)
  }finally{vi.unstubAllGlobals()}
})
it('bounds the local playtest history and counts a purchase only once',()=>{
  const data=new Map<string,string>()
  vi.stubGlobal('document',{hidden:false});vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k),setItem:(k:string,v:string)=>data.set(k,v)})
  try{
    for(let i=0;i<30;i++){const s=initial(),record=playtest(s);s.book.recent.unshift({amount:-100,label:'Test purchase',at:0});record();record()}
    const rows=JSON.parse(data.get('seabrook.playtest.v1')!)
    expect(rows).toHaveLength(24);expect(rows[23].purchases).toBe(1)
  }finally{vi.unstubAllGlobals()}
})
