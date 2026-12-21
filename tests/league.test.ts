import {expect,it} from 'vitest'
import {decode,initial,tick,upgrade} from '../src/simulation/airport'
import {airlineValue,recordLeague,rivals,rivalValue,standing} from '../src/simulation/league'
import {claim,openGate,place,remove,upgradeRoom} from '../src/simulation/concourse'
import {purchase,sell} from '../src/simulation/fleet'
import {orderRunway} from '../src/simulation/infrastructure'
import {markTime,returnFromBreak} from '../src/simulation/offline'
import {maximum} from './maximum'
import {hub} from './hub'

it('migrates a live v6 airport without replaying earlier passes or losing state',()=>{
  for(const s of [initial(),hub(),maximum()]){
    for(let i=0;i<120;i++)tick(s)
    const legacy=structuredClone(s)
    delete legacy.leagueBest
    const copy=decode(structuredClone(legacy))!
    expect(copy).toEqual({...legacy,leagueBest:standing(s).rank})
    expect(recordLeague(copy)).toBe(false)
    expect(decode({...legacy,leagueBest:-100})).toEqual(copy)
  }
})
it('counts each owned asset once, including paid work awaiting runway clearance',()=>{
  const s=initial()
  expect(airlineValue(s)).toBe(18000)
  s.cash=100000
  const before=airlineValue(s)
  expect(upgrade(s)).toBe(true)
  expect(place(s,0,'security',0)).toBe(true)
  expect(upgradeRoom(s,0,1)).toBe(true)
  expect(upgradeRoom(s,0,2)).toBe(true)
  expect(purchase(s,'sparrow',2)).toBe(true)
  expect(orderRunway(s,2)).toBe(true)
  expect(airlineValue(s)).toBe(before)
  expect(sell(s,2)).toBe(true)
  expect(airlineValue(s)).toBe(before-3600)
  expect(remove(s,0)).toBe(true)
  expect(airlineValue(s)).toBe(before-3600-5625)
  s.flights=1
  const previous=airlineValue(s)
  expect(openGate(s)).toBe(true)
  expect(airlineValue(s)-previous).toBe(8000+1500-6600)
  expect(openGate(s)).toBe(false)
})
it('uses integer targets, distinct capped growth and a strict overtake',()=>{
  const s=initial()
  s.cash=17000
  expect(standing(s)).toMatchObject({rank:7,gap:1})
  s.cash++
  expect(recordLeague(s)).toBe(true)
  expect(standing(s).rank).toBe(6)
  expect(recordLeague(s)).toBe(false)
  s.elapsed=600
  expect(standing(s).rank).toBe(7)
  expect(s.leagueBest).toBe(6)
  expect(new Set(rivals.map(r=>r.rate)).size).toBe(6)
  for(const r of rivals){
    expect(rivalValue(r,600)).toBe(r.base+r.rate)
    expect(rivalValue(r,600*360)).toBe(rivalValue(r,Number.MAX_SAFE_INTEGER))
  }
  markTime(s,1000)
  const before=standing(s)
  returnFromBreak(s,28801000)
  expect(standing(s)).toEqual(before)
  expect(decode(structuredClone(s))!.leagueBest).toBe(6)
})
it('records a real grant once without any league payout or duplicate title',()=>{
  const s=initial()
  s.cash=16900;place(s,0,'kiosk',0)
  const before=s.cash
  expect(claim(s)).toBe(true)
  expect(recordLeague(s)).toBe(true)
  expect(s.cash-before).toBe(600)
  const copy=decode(structuredClone(s))!
  expect(recordLeague(copy)).toBe(false)
  expect(copy.book).toEqual(s.book)
})

import {earnedTitle,leagueTitles,passMessage} from '../src/simulation/league'
import {financeSummary,leagueAction,leagueBoard} from '../src/ui/league'
import {worldActions} from '../src/ui/worldActions'

it('keeps five earned titles across rank losses and does not change certification or pay prizes',()=>{
  const s=initial()
  for(let next=6;next>=1;next--){
    const before=s.leagueBest!
    s.cash=standing(s).target-8000
    const cash=s.cash
    expect(recordLeague(s)).toBe(true)
    const text=passMessage(next,before)
    expect(text).toContain(rivals[next-1].name)
    expect(text).toContain('World rank #'+next)
    if(next>1)expect(text).toContain(rivals[next-2].name)
    expect(passMessage(next,next)).toBe('')
    expect(s.leagueBest).toBe(next)
    expect(s.cash).toBe(cash)
    expect(s.tier).toBe(1)
  }
  expect(passMessage(1,2)).toContain('YOU ARE THE AIRPORT BILLIONAIRE!')
  expect(leagueBoard(s)).toContain('Keep growing')
  s.cash=10000
  const restored=decode(structuredClone(s))!
  expect(standing(restored).rank).toBe(7)
  expect(earnedTitle(restored.leagueBest!)).toBe('Airport Billionaire')
  expect(leagueTitles).toHaveLength(5)
  expect(leagueBoard(restored).match(/✓ Earned/g)).toHaveLength(5)
  const elapsed=restored.elapsed
  tick(restored)
  expect(restored.elapsed).toBe(elapsed+1)
})
it('renders seven illustrated cards, a strict next target and one existing airport action',()=>{
  const s=initial()
  const summary=financeSummary(s)
  expect(summary).toContain('$18,000')
  expect(summary).toContain('$7,001 to pass SkySwift')
  expect(summary).toContain('All-time profit')
  expect(summary).not.toContain('Cash journal')
  s.onboarding.done=true;s.onboarding.step=6;s.flights=1
  const board=leagueBoard(s)
  expect(board.match(/<li /g)).toHaveLength(7)
  expect(board.match(/class="crest"/g)).toHaveLength(7)
  expect(board.match(/data-act="race"/g)).toHaveLength(1)
  expect(worldActions(s).slice(0,3)).toContainEqual(leagueAction(s))
  expect(leagueAction(s).key).toBe('build-B2')
  expect(board).toContain('Seabrook Air')
  expect(board).toContain('Next rival')
})

it('records a pass on departure and reloads without repeating the transaction',()=>{
  for(const rival of [5,0]){
    const s=initial()
    s.onboarding.done=true;s.onboarding.step=6
    for(let n=0;n<800&&(s.phase!=='TAKEOFF'||s.ticks<65);n++)tick(s)
    expect(s.phase).toBe('TAKEOFF')
    s.cash=rivalValue(rivals[rival],s.elapsed)-8100
    s.leagueBest=standing(s).rank
    expect(s.leagueBest).toBe(rival+2)
    const loaded=decode(JSON.parse(JSON.stringify(s)))!
    for(let n=0;n<80&&!loaded.flights;n++)tick(loaded)
    expect(loaded.flights).toBe(1)
    expect(loaded.leagueBest).toBe(rival+1)
    const again=decode(structuredClone(loaded))!
    tick(again)
    expect(again.book).toEqual(loaded.book)
    expect(again.cash).toBe(loaded.cash)
    expect(recordLeague(again)).toBe(false)
  }
})
