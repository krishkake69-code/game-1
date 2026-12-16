import type {Airport} from './airport'
import type {Room} from './concourse'
import {stands,type Gate} from '../config/airfield'

export type Terminal='A'|'B'|'C'
export type Selection=Terminal|boolean
export interface Hall {level:1|2;pier:boolean;rooms:(Room|null)[]}
export const terminals={
  A:{name:'Seabrook',offset:0,fee:80},
  B:{name:'Harbor',offset:80,fee:160},
  C:{name:'Crown',offset:142,fee:220}
}
export function terminalId(id:Selection):Terminal{return typeof id==='boolean'?id?'B':'A':id}
export function hall(s:Airport,id:Selection):Hall|undefined{
  switch(terminalId(id)){case 'A':return s;case 'B':return s.infrastructure.terminalB;case 'C':return s.infrastructure.terminalC}
}
export function site(gate?:Gate|null){return gate?stands[gate].terminal:'A'}
export function layoutAt(s:Airport,g?:Gate|null){return hall(s,site(g))??s}
export function validHall(b:Hall,validRoom:(r:Room)=>boolean){
  return !!b&&[1,2].includes(b.level)&&typeof b.pier==='boolean'&&Array.isArray(b.rooms)&&b.rooms.length===8&&b.rooms.every((r,i)=>r===null||((b.pier||i<4)&&validRoom(r)))
}
