import {districts,ground,stands,type Gate} from './airfield'
import {terminals,type Terminal} from '../simulation/terminals'
import {runways,type RunwayLevel} from './runway'
import type {Airport} from '../simulation/airport'

export function projectPoint(id:string){
  if((id.startsWith('build-')&&id!=='build-east')||id.startsWith('improve-')){
    const g=stands[id.split('-')[1] as Gate]
    return {x:g.x,z:g.z}
  }
  if(id.startsWith('depot-'))id=id.slice(6)
  if(/^(room|upgrade|pier)-/.test(id)){
    const [kind,terminal,slot]=id.split('-')
    const x=terminals[terminal as Terminal].offset,shift=terminal==='A'?0:ground.concourseShift
    return kind==='pier'?{x:x+7,z:-25+shift}:{x:x-8+6*Math.floor(+slot/2),z:-28.25+shift+6.5*(+slot%2)}
  }
  if(id==='hangar'||id==='warehouse')return {x:id==='hangar'?169:182,z:-31}
  if(id==='hall')return {x:5.2,z:-12.1}
  if(id==='runway')return {x:16,z:5}
  if(id==='build-east')return {x:34,z:-10}
  if(id.startsWith('harbor-'))return {x:id==='harbor-land'?66:77,z:id==='harbor-land'?-12:-40}
  if(id.startsWith('sound-'))return {x:id==='sound-bank'?80:110,z:22}
  if(id.startsWith('crown-'))return {x:id==='crown-logistics'?174:id==='crown-crown'?104:141,z:id.startsWith('crown-t')||id==='crown-hall'?-39:-24}
}

export type SiteKind='land'|'paving'|'structure'|'gate'|'room'
export interface Site {kind:SiteKind;x:number;z:number;width:number;depth:number;y:number;mirror?:number}
const parcels={'build-east':districts.east,'harbor-land':districts.harbor,'sound-bank':districts.bank,'crown-crown':districts.crown,'crown-logistics':districts.logistics}
export function workSite(s:Airport,id:string):Site{
  if(Object.hasOwn(parcels,id)){
    const [l,r,b,f]=parcels[id as keyof typeof parcels]
    return {kind:'land',x:(l+r)/2,z:(b+f)/2,width:r-l,depth:f-b,y:0}
  }
  if(id==='runway'||id==='sound-heavy'||id==='sound-pave'){
    const main=id==='runway',center=main?0:110
    const end=main?30.8+runways[(s.infrastructure.runway??1) as RunwayLevel].extension:38
    return {kind:'paving',x:id==='sound-pave'?center:center+end+3.5,z:main?5:22,
      width:id==='sound-pave'?76:7,depth:6.6,y:0,mirror:id==='sound-pave'?undefined:center-end-3.5}
  }
  const {x,z}=projectPoint(id)!
  if(id.startsWith('room-')||id.startsWith('upgrade-'))return {kind:'room',x,z,width:4.9,depth:4.9,y:.32}
  if(id.startsWith('build-')||id.startsWith('improve-'))return {kind:'gate',x,z,width:11,depth:8,y:id.startsWith('improve')?.16:0}
  if(id==='crown-hall')return {kind:'structure',x:121.5,z:-39,width:5,depth:5,y:0,mirror:159.5}
  if(id==='harbor-hall')return {kind:'structure',x:90,z:-40,width:4,depth:4,y:0}
  const depot=id.startsWith('depot-'),roof=depot&&s.cargo?.[id==='depot-hangar'?'hangar':'warehouse']
  const width=id==='hall'?4.4:id==='harbor-terminal'?22:id==='crown-terminal'?33:11.8
  return {kind:'structure',x,z,width,depth:depot?10.9:id.startsWith('pier')?12.9:4.6,y:roof?5.92:0}
}
