import {expect,it} from 'vitest'
import {decode,initial,tick,upgrade} from '../src/simulation/airport'
import {demandPercent,eligibleReputation,weighted} from '../src/simulation/reputation'
import {dispatch,manifest,purchase,quote,repair,settle} from '../src/simulation/fleet'
import {openGate,place} from '../src/simulation/concourse'
import {buildHarbor,construct} from '../src/simulation/infrastructure'
import {markTime,returnFromBreak,collectAway} from '../src/simulation/offline'

it('uses the four specified weights and bounds demand within aircraft capacity',()=>{
  for(const [key,weight] of Object.entries({satisfaction:40,reliability:25,service:20,efficiency:15})){
    expect(weighted({satisfaction:0,reliability:0,service:0,efficiency:0,[key]:100})).toBe(weight)
  }
  const s=initial(),a=s.fleet[0]
  expect(s.reputation.score).toBe(20);expect(demandPercent(20)).toBe(100)
  expect(quote(s,a).net).toBe(1260)
  a.model='skyline'
  a.demandPct=demandPercent(-5);expect(manifest(a)).toBe(46)
  a.demandPct=demandPercent(105);expect(manifest(a)).toBe(53)
  a.model='sparrow';expect(manifest(a)).toBe(24)
  expect(eligibleReputation(s,25)).toBe(false)
})
it('settles a score once and preserves it across reload and offline collection',()=>{
  const s=initial()
  while(s.flights<1)tick(s)
  expect(s.reputation.score).toBe(22)
  const r=structuredClone(s.reputation),restored=decode(JSON.parse(JSON.stringify(s)))!
  restored.phase='TAKEOFF'
  expect(settle(restored,restored.fleet[0])).toBe(false)
  markTime(restored,1000);returnFromBreak(restored,1000+3600000);expect(collectAway(restored)).toBeGreaterThan(0)
  expect(restored.reputation).toEqual(r)
  expect(decode({...s,reputation:{...r,score:101}})).toBeNull()
  expect(decode({...s,reputation:{...r,history:Array(13).fill(r.history[0])}})).toBeNull()
})
it('credits legacy departures without inventing measurements or changing an active manifest',()=>{
  const s=initial();s.flights=100;s.phase='BOARDING';s.ticks=20
  const {reputation:ignored,...old}=s
  delete old.fleet[0].demandPct
  const next=decode(structuredClone(old))!
  expect(next.reputation).toEqual({score:40,last:100,peak:40,delta:0,history:[]})
  expect(next.ticks).toBe(20);expect(next.fleet).toEqual(old.fleet)
  while(next.flights<101)tick(next)
  expect(next.reputation.history).toHaveLength(0)
  while(next.flights<102)tick(next)
  expect(next.reputation.history).toHaveLength(1)
})
it('compares 250 real departures across four airport strategies and recovers after improvements',()=>{
  const table:Record<string,number[]>={}
  for(const mode of ['starter','efficient','neglected','six gates']){
    const s=initial(),managed=mode==='efficient'||mode==='six gates'
    if(mode!=='starter')s.cash=200000
    if(mode!=='starter'){while(!s.flights)tick(s);openGate(s)}
    if(managed){
      upgrade(s)
      for(const [slot,kind] of (['kiosk','baggage','cafe','lounge'] as const).entries())place(s,slot,kind,0)
    }
    if(mode==='neglected'){s.fleet.forEach(a=>a.condition=10)}
    if(mode==='six gates'){
      construct(s,'east');buildHarbor(s,'land');buildHarbor(s,'terminal');buildHarbor(s,'hall')
      for(const [slot,kind] of (['kiosk','baggage','cafe','lounge'] as const).entries())place(s,slot,kind,0,true)
      for(const g of ['A2','A3','B1','B3'] as const){
        expect(construct(s,g)).toBe(true);const id=s.nextId
        expect(purchase(s,'sparrow',id)).toBe(true);expect(dispatch(s,id,g,'greenfield')).toBe(true)
      }
    }
    const checkpoints:number[]=[]
    for(let i=0;i<250000&&s.flights<250;i++){
      const flights=s.flights,score=s.reputation.score
      tick(s)
      if(managed)for(const a of s.fleet){
        if(a.condition<70&&!a.shop)repair(s,a.id)
        if(a.grounded&&!a.shop)a.grounded=false
      }
      if(flights!==s.flights){
        if(Math.abs(s.reputation.score-score)>2)throw Error('Abrupt change')
        if([10,40,100,250].includes(s.flights))checkpoints.push(s.reputation.score)
      }
    }
    expect(checkpoints).toHaveLength(4);expect(s.reputation.history).toHaveLength(12)
    expect(s.book.revenue-s.book.expenses).toBeGreaterThan(0);table[mode]=checkpoints
    if(mode==='neglected'){
      const before=s.reputation.score;upgrade(s);place(s,0,'cafe',0);place(s,1,'lounge',0)
      while(s.flights<280)tick(s)
      expect(s.reputation.score).toBeGreaterThan(before)
    }
  }
  expect(table.efficient[3]).toBeGreaterThan(table.neglected[3])
  console.info('Reputation at 10/40/100/250 departures',table)
})
