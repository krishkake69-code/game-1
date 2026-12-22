import {advanceTier} from './tiers'
import {built,type Gate} from './infrastructure'
import {gateGrade,logCash} from './fleet'
import type {Airport} from './airport'
export const gateWorks=[
  {name:'Foundation',capacity:0,cost:0},
  {name:'Regional stand',capacity:48,cost:0},
  {name:'Commercial gate',capacity:180,cost:5200},
  {name:'Heavy aircraft gate',capacity:320,cost:15000}
]
export function improveStand(s:Airport,g:Gate,target:number){
  if(!built(s,g)||!Number.isInteger(target)||target<2||target>3||target!==gateGrade(s,g)+1||s.cash<gateWorks[target].cost)return false
  logCash(s,'Fit out '+g+' · '+gateWorks[target].name,-gateWorks[target].cost)
  ;(s.infrastructure.grades??={})[g]=target
  advanceTier(s);return true
}
