import {terminalCrew} from './fleet'
import {stands,type Gate} from '../config/airfield'
import {roomCount} from './concourse'
import type {Airport} from './airport'

export function satisfaction(s:Airport,gate?:Gate): {score:number;summary:string} {
  const b=gate&&stands[gate].terminal==='B'?s.infrastructure.terminalB:undefined
  const layout=b??s
  const arrivals=2*(layout.level+roomCount(layout,'baggage')+terminalCrew(s,!!b).baggage)
  const boarding=2*(layout.level+roomCount(layout,'kiosk')+terminalCrew(s,!!b).checkin)
  const cafes=roomCount(layout,'cafe'),lounges=roomCount(layout,'lounge')
  const activeConds=s.fleet.filter(a=>a.gate!==null&&(!gate||stands[a.gate].terminal===stands[gate].terminal)).map(a=>a.condition)
  const minCond=activeConds.length?Math.min(...activeConds):100

  let score=55
  score+=Math.min(20,Math.max(0,(arrivals+boarding-4)*4))
  if(arrivals!==boarding)score-=5
  score+=Math.min(15,cafes*7+lounges*8)
  score+=minCond>=70?10:minCond<40?-10:0
  score+=Math.min(10,roomCount(layout,'restroom')*(arrivals===boarding?3:5)+roomCount(layout,'restaurant')*2+roomCount(layout,'premium')*4)
  score=Math.max(20,Math.min(100,score))

  const parts:string[]=[]
  if(cafes+lounges>0)parts.push(`Passengers enjoy your ${cafes?'café':'lounge'}`)
  else parts.push('Add a café or lounge for commercial comfort')
  if(arrivals<boarding)parts.push('baggage claim is slower than boarding')
  else if(boarding<arrivals)parts.push('boarding is slower than baggage claim')
  else if(minCond<50)parts.push('an active aircraft needs maintenance')
  else parts.push('terminal lanes are balanced')

  return {score,summary:parts.join(', ')+'.'}
}
