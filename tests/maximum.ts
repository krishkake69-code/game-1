import {atGate,purchase,dispatch,unlock} from '../src/simulation/fleet'
import {gateIds} from '../src/simulation/infrastructure'
import {fundSound} from '../src/simulation/traffic'
import {fitDepot} from '../src/simulation/logistics'
import {place} from '../src/simulation/concourse'
import {freightBase} from './hub'

export function maximum(){
  const s=freightBase()
  fundSound(s,'heavy')
  for(const key of ['hangar','warehouse'] as const)fitDepot(s,key,s.cargo![key])
  unlock(s,'azure');unlock(s,'metro')
  place(s,1,'security',0,'C');place(s,2,'duty',0,'C')
  for(const g of gateIds)if(!atGate(s,g)){
    const id=s.nextId,cargo=g==='C4'||g==='C5',abroad=g==='C1'||g==='C2'
    if(purchase(s,cargo?'titan':abroad?'skyline':'sparrow',id)!==true)throw Error('Purchase failed at '+g)
    if(dispatch(s,id,g,cargo?g==='C4'?'metro':'lakeside':abroad?'azure':'greenfield')!==true)throw Error('Dispatch failed at '+g)
  }
  return s
}
