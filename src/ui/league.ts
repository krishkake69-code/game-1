import type {Airport} from '../simulation/airport'
import {standing} from '../simulation/league'
import {dollars} from './cards'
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
    ${a.next?`<div class="nextRival">Next · ${a.next.name}<b id="leagueTarget">${dollars(a.target-1)}</b></div>
    <progress id="leagueMeter" aria-label="Progress to pass ${a.next.name}" max="${a.target}" value="${a.value}"></progress>`:''}
    <strong id="leagueGap">${gapText(a)}</strong>
  </section>`
}
// Only refresh visible figures between transactions. A rank change reorders the board.
export function refreshLeague(s:Airport,root:HTMLElement){
  const a=standing(s)
  if(root.querySelector<HTMLElement>('.leagueHero')?.dataset.rank!==String(a.rank))return false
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
