import type {Airport} from '../simulation/airport'
import {models,routes} from '../simulation/fleet'
import {caption,worldActions} from './worldActions'
import {earnedTitle,growthLimit,leagueTitles,rivals,rivalValue,standing} from '../simulation/league'
import {advanced,dollars} from './cards'
import {setText} from './dom'
import {icon} from './icons'

type Standing=ReturnType<typeof standing>
const gapText=(a:Standing)=>a.next?dollars(a.gap)+' to pass '+a.next.name:'You lead the league!'
export function financeSummary(s:Airport){
  const a=standing(s)
  return `<section class="leagueHero" data-rank="${a.rank}" aria-label="Tycoon League">
    <div class="leagueHeading"><strong>${icon('trophy')} World rank #${a.rank}</strong><span>Simulated rivals</span></div>
    <div class="leagueValue">Seabrook Air · Airline value<b>${dollars(a.value)}</b></div>
    <div class="leagueStats"><span>${icon('wallet')}Cash<b>${dollars(s.cash)}</b></span>
    <span>${icon('upgrade')}All-time profit<b>${dollars(s.book.revenue-s.book.expenses)}</b></span></div>
    ${a.next?`<div class="nextRival"><span>${badge(a.next.name)}Next · ${a.next.name}</span><b id="leagueTarget">${dollars(a.target-1)}</b></div>
    <progress id="leagueMeter" aria-label="Progress to pass ${a.next.name}" max="${a.target}" value="${a.value}"></progress>`:''}
    <strong id="leagueGap">${gapText(a)}</strong>
  </section>`
}
// Only refresh visible figures between transactions. A rank change reorders the board.
export function refreshLeague(s:Airport,root:HTMLElement){
  const a=standing(s)
  if(root.querySelector<HTMLElement>('.leagueHero')?.dataset.rank!==String(a.rank))return false
  const board=root.querySelector('.leagueBoard')
  if(board){
    board.querySelectorAll('[data-rival]').forEach((el,i)=>setText(el,dollars(rivalValue(rivals[i],s.elapsed))))
    if(s.elapsed>=growthLimit)board.querySelectorAll('[data-growth]').forEach(el=>setText(el,'At limit'))
  }
  if(a.next){
    const meter=root.querySelector<HTMLProgressElement>('#leagueMeter')!
    if(meter.max!==a.target){
      meter.max=a.target
      setText(root.querySelector('#leagueTarget')!,dollars(a.target-1))
      setText(root.querySelector('#leagueGap')!,gapText(a))
    }
  }
  return true
}

// The badge paths share a 36 px shield and stay independent of WebGL.
const badges={
  'Titan Global':['#6543a2','M6 11h24l-5 5h-4v11h-6V16h-4Z'],
  'Atlas Airways':['#126095','M4 25 15 7l5 8-6 10Zm13 0 6-10 8 10Z'],
  'Horizon Air':['#ae4433','M6 19a12 12 0 0 1 24 0Zm1 3h22l-5 4H12Z'],
  AeroNova:['#235182','M18 4l3 10 11 4-11 3-3 11-4-11-10-3 10-4Z'],
  CloudJet:['#136e89','M10 25a6 6 0 0 1 0-12 8 8 0 0 1 15 2 5 5 0 0 1 0 10Z'],
  SkySwift:['#27784b','M4 10l13 7L32 8 20 26l-5-4Z'],
  'Seabrook Air':['#156354','M4 12h11l3-7 3 7h11l-11 7 1 8-4-2-4 2 1-8Z']
} as const
function badge(name:keyof typeof badges){
  const [color,path]=badges[name]
  return `<svg class="crest" viewBox="0 0 36 36" aria-hidden="true">
    <path fill="${color}" d="M2 3Q18-2 34 3v14Q33 29 18 36 3 29 2 17Z"/>
    <path fill="#fff7dc" d="${path}"/></svg>`
}
function raceAction(s:Airport){
  const action=leagueAction(s)
  const price=caption(action,s.cash)
  return `<button data-act="race" data-offer="${action.key}">${icon(action.icon)}${action.label}${price?' · '+price:''}${icon('arrow')}</button>`
}
export function leagueAction(s:Airport){
  const options=worldActions(s).slice(0,3)
  return options.find(a=>a.cost===undefined||a.cost<=s.cash)??options[0]??{key:'live',label:'Watch flights',icon:'airliner',x:0,z:0}
}
function sandbox(s:Airport){
  const planes=new Set(s.fleet.map(a=>a.model)).size,places=s.unlocked.length
  return `<div class="freePlay"><b>Keep growing</b><span>Plane types ${planes}/${Object.keys(models).length}</span>
    <span>Routes ${places}/${Object.keys(routes).length}</span><span>Airport level ${s.tier??1}/5</span></div>`
}
export function leagueBoard(s:Airport){
  const a=standing(s),best=s.leagueBest??a.rank
  const rows=rivals.map((r,i)=>{
    const rank=i+1+(i>=a.rank-1?1:0)
    return `<li class="${a.next===r?'chasing':''}"><b>#${rank}</b>${badge(r.name)}
      <strong>${r.name}<span>${a.next===r?'Next rival':best<=i+1?'Passed before':''}</span></strong>
      <b><span data-rival="${i}">${dollars(rivalValue(r,s.elapsed))}</span><span data-growth>${growth(r.rate,s.elapsed)}</span></b></li>`
  })
  rows.splice(a.rank-1,0,`<li class="ownAirline" aria-current="true"><b>#${a.rank}</b>${badge('Seabrook Air')}
    <strong>Seabrook Air<span>You · ${earnedTitle(best)??'New airline'}</span></strong><b>${dollars(a.value)}</b></li>`)
  return `${raceAction(s)}${a.rank===1?sandbox(s):''}
    <ol class="leagueBoard" aria-label="Tycoon League standings">${rows.join('')}</ol>
    ${advanced(leagueTitles.map(t=>'<div class="leagueTitle"><b>'+t.name+'</b><span>'+(best<=t.rank?'✓ Earned':'Reach #'+t.rank)+'</span></div>').join(''),'honors','Your titles · Best rank #'+best)}`
}
function growth(rate:number,ticks:number){
  return ticks>=growthLimit?'At limit':'+'+dollars(rate)+'/game min'
}
