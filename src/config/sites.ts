import {ground,stands,type Gate} from './airfield'
import {terminals,type Terminal} from '../simulation/terminals'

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
