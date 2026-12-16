function check(ok:boolean){if(!ok)throw Error('Hub setup failed')}
import {initial,decode,tick,upgrade,onMovementArea} from '../src/simulation/airport'
import {openGate} from '../src/simulation/concourse'
import {clock,construct,buildHarbor,orderRunway,gateIds,built} from '../src/simulation/infrastructure'
import {dispatch,purchase} from '../src/simulation/fleet'

export function hub(){
  const s=initial();s.cash=650000;s.flights=100;s.reputation.score=s.reputation.peak=60
  openGate(s);upgrade(s);orderRunway(s,2);while(s.infrastructure.runwayOrder)tick(s)
  construct(s,'east');buildHarbor(s,'land');buildHarbor(s,'terminal')
  for(const g of ['A2','A3','B1','B3'] as const){
    check(construct(s,g))
    const id=s.nextId
    check(purchase(s,'sparrow',id)&&dispatch(s,id,g,'greenfield'))
  }
  return s
}
import {fundSound} from '../src/simulation/traffic'
import {buildCrown} from '../src/simulation/infrastructure'
import {improveStand} from '../src/simulation/stands'
import {place} from '../src/simulation/concourse'
export function port(){
  const s=hub();s.cash=2000000
  fundSound(s,'bank');fundSound(s,'pave')
  buildCrown(s,'crown');buildCrown(s,'terminal');buildCrown(s,'hall')
  construct(s,'C1');construct(s,'C2')
  orderRunway(s,3);while(s.infrastructure.runwayOrder)tick(s)
  improveStand(s,'C1',3)
  s.reputation.score=s.reputation.peak=85
  return s
}
export function internationalHub(){
  const s=port()
  check(place(s,0,'immigration',0,'C'))
  return s
}
import {fitDepot} from '../src/simulation/logistics'
export function freightBase(){
  const s=internationalHub()
  buildCrown(s,'logistics')
  for(const g of ['B4','C3','C4','C5'] as const)check(construct(s,g))
  improveStand(s,'C4',3);improveStand(s,'C5',3)
  check(fitDepot(s,'warehouse',0))
  return s
}
