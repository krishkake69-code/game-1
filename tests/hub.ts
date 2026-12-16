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
