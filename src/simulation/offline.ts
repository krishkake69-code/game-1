import {stands} from '../config/airfield'
import type {Airport} from './airport'
import {terminalCrew,logCash,quote} from './fleet'

export const MAX_AWAY=8*3600
export interface Offline{anchor:number;seconds:number;pending:number;away?:number}
export function validOffline(v:Offline){
  return !!v&&Number.isSafeInteger(v.anchor)&&v.anchor>0&&v.anchor<=8640000000000000&&
    Number.isSafeInteger(v.seconds)&&v.seconds>=0&&v.seconds<=MAX_AWAY&&
    (v.away===undefined||(Number.isSafeInteger(v.away)&&v.away>=v.seconds))&&
    Number.isSafeInteger(v.pending)&&v.pending>=0&&v.pending<=v.seconds*5000
}
// Limit historical throughput by today's eligible, fully worn operating fleet.
export function overnightRate(s:Airport){
  if(!s.elapsed||!s.flights)return 0
  let potential=0,eligible=0
  for(const a of s.fleet){
    if(a.model==='titan'||!a.gate||a.grounded||a.shop||!a.flights||s.suspended.includes(a.route))continue
    eligible++
    const net=quote(s,{...a,event:undefined,condition:0,crew:terminalCrew(s,stands[a.gate].terminal)}).net
    potential+=Math.max(0,net)/(60*a.interval)
  }
  const historical=(s.book.revenue-s.book.expenses)/(s.elapsed*.1)
  const hourlyLimit=eligible<2?eligible*1500:6000+3000*(eligible-2)
  return Math.min(hourlyLimit/3600,.5*Math.max(0,Math.min(10000,potential,historical)))
}
export function markTime(s:Airport,now:number){
  if(!Number.isSafeInteger(now)||now<=0||now>8640000000000000)return
  if(!s.offline)s.offline={anchor:now,seconds:0,pending:0}
  else s.offline.anchor=Math.max(now,s.offline.anchor)
}
export function returnFromBreak(s:Airport,now:number){
  if(!Number.isSafeInteger(now)||now<=0||now>8640000000000000)return
  const last=s.offline
  if(last&&now>last.anchor){
    const away=Math.floor((now-last.anchor)/1000),seconds=Math.min(MAX_AWAY-last.seconds,away)
    if(seconds>=60){
      const amount=Math.floor(overnightRate(s)*seconds)
      if(amount>0){last.away=(last.away??last.seconds)+away;last.seconds+=seconds;last.pending+=amount}
    }
  }
  markTime(s,now)
}
export function collectAway(s:Airport,multiplier:1|2=1){
  const o=s.offline
  if(!o?.pending)return 0
  const amount=multiplier===2?o.pending*2:o.pending
  if(!Number.isSafeInteger(amount)||!Number.isSafeInteger(s.cash+amount))return 0
  o.pending=0;o.seconds=0;delete o.away
  logCash(s,multiplier===2?'Offline operations · 2× ad bonus':'Offline operations',amount);return amount
}
