import {describe,it,expect} from 'vitest'
import {initial,tick,onMovementArea,upgrade,decode,valid} from '../src/simulation/airport'
import {clock,construct,built,gateIds,stands,parcelCost} from '../src/simulation/infrastructure'
import {changeStaff,dispatch,purchase,quote} from '../src/simulation/fleet'
import {claim,openGate,place} from '../src/simulation/concourse'
import {taxiGraph,taxiRoute} from '../src/simulation/taxiway'
import {eastApron} from '../src/rendering/eastApron'
import {Mesh,InstancedMesh} from 'three'

function regional(){
  const s=initial();s.cash=100000;s.flights=1;upgrade(s);openGate(s)
  return s
}
function expanded(){
  const s=regional();construct(s,'east')
  for(const g of ['A2','A3'] as const){
    expect(construct(s,g)).toBe(true)
    const id=s.nextId;expect(purchase(s,'sparrow',id)).toBe(true)
    expect(dispatch(s,id,g,'greenfield')).toBe(true)
  }
  return s
}
describe('east apron construction',()=>{
  it('validates ownership, cash and foundations and journals each purchase once',()=>{
    const s=initial();expect(construct(s,'east')).toBe(false);expect(construct(s,'A3')).toBe(false)
    s.flights=1;s.cash=40000;openGate(s);upgrade(s);s.cash=parcelCost-1
    expect(construct(s,'east')).toBe(false);s.cash++
    expect(construct(s,'east')).toBe(true);expect(s.cash).toBe(0);expect(construct(s,'east')).toBe(false)
    expect(construct(s,'A2')).toBe(false);s.cash=stands.A2.cost
    expect(construct(s,'A2')).toBe(true);expect(construct(s,'A2')).toBe(false)
    expect(s.cash).toBe(0);expect(s.fleet).toHaveLength(2);expect(s.book.recent[0].amount).toBe(-7500)
  })
  it('keeps locked gates disconnected and gives both open stands independent spurs',()=>{
    expect(taxiRoute('eastRunway','A2')).toEqual([])
    const gates=['A2','A3'] as const,graph=taxiGraph(gates)
    expect(graph.links.get('A2Junction')?.some(e=>e.to==='A3Junction'&&e.distance===14)).toBe(true)
    for(const g of gates){
      const path=taxiRoute('eastRunway',g,gates)
      expect(path.at(-1)).toEqual([stands[g].x,.16,stands[g].z])
      expect(path).toBe(taxiRoute('eastRunway',g,gates))
      expect(taxiRoute(stands[g].push,'eastRunway',gates).at(-1)).toEqual([16,.16,5])
    }
    const s=regional();purchase(s,'falcon',3);expect(dispatch(s,3,'A2','greenfield')).toBe(false)
    construct(s,'east');construct(s,'A3');expect(dispatch(s,3,'A3','greenfield')).toBe(true)
    purchase(s,'sparrow',4);expect(dispatch(s,4,'A3','greenfield')).toBe(false)
  })
  it('migrates a live v3 airport without changing any legacy game data',()=>{
    const s=regional();place(s,1,'lounge',3);claim(s);changeStaff(s,'engineer',1,0)
    for(let i=0;i<1800;i++)tick(s)
    expect(s.book.recent.some(e=>e.receipt)).toBe(true)
    expect(s.fleet.some(a=>a.condition<100)).toBe(true)
    const {infrastructure:_,onboarding:__,operations:___,...rest}=JSON.parse(JSON.stringify(s))
    const v3={...rest,version:3},migrated=decode(v3)!
    const {infrastructure,onboarding,operations,version,...after}=migrated
    const {version:oldVersion,...before}=v3
    expect(oldVersion).toBe(3);expect(version).toBe(6);expect(after).toEqual(before)
    expect(onboarding.done).toBe(true)
    expect(infrastructure.stands).toEqual({})
    expect(decode({...v3,fleet:[{...s.fleet[0],gate:'A2'}]})).toBeNull()
  })
  it('rejects orphaned, ambiguous and simultaneously reserved stand clocks',()=>{
    const s=expanded()
    expect(decode({...s,infrastructure:{...s.infrastructure,east:false}})).toBeNull()
    expect(decode({...s,infrastructure:{...s.infrastructure,stands:{X9:s.secondary}}})).toBeNull()
    expect(decode({...s,infrastructure:{...s.infrastructure,stands:{A2:null}}})).toBeNull()
    s.infrastructure.stands.A3!.phase='LANDING';expect(valid(s)).toBe(false)
  })
  it('retains per-tail receipts, fair movement and exact state through four-gate reloads',()=>{
    let s=expanded()
    const opening=s.cash,expense=s.book.expenses,revenue=s.book.revenue,start=performance.now()
    for(let i=1;i<=216000;i++){
      tick(s)
      let holders=0;for(const g of gateIds)if(built(s,g)&&onMovementArea(clock(s,g)))holders++
      if(holders>1)throw Error('Conflicting movement reservations')
      if(i%36000===0){
        const copy=decode(JSON.parse(JSON.stringify(s)));expect(copy).toEqual(s);s=copy!
      }
    }
    const rotations=s.fleet.map(a=>a.flights)
    expect(Math.min(...rotations)).toBeGreaterThan(70);expect(Math.max(...rotations)-Math.min(...rotations)).toBeLessThan(15)
    expect(s.cash-opening).toBe(s.book.revenue-revenue-(s.book.expenses-expense))
    expect(quote(s,s.fleet[2]).operations-quote(s,s.fleet[0]).operations).toBe(48)
    console.info('Four-gate six-hour soak',{rotations,ms:Math.round(performance.now()-start),saveBytes:JSON.stringify(s).length})
  })
  it('creates detailed district geometry only when its plots are purchased',()=>{
    const s=regional(),view=eastApron()
    function metrics(){
      let meshes=0,triangles=0
      view.group.traverse(obj=>{if(obj instanceof Mesh){
        meshes++;triangles+=(obj.geometry.index?.count??obj.geometry.attributes.position.count)*(obj instanceof InstancedMesh?obj.count:1)/3
      }});return {meshes,triangles}
    }
    view.sync(s);expect(metrics().meshes).toBe(0)
    construct(s,'east');view.sync(s);const land=metrics()
    construct(s,'A2');construct(s,'A3');view.sync(s);const total=metrics()
    expect(total.meshes).toBeGreaterThan(land.meshes);view.sync(s);expect(metrics()).toEqual(total)
    console.info('Expanded district geometry',total)
  })
})

import {movementPaths} from '../src/rendering/world'
import {Vector3} from 'three'
it('keeps aircraft envelopes clear of every other parked stand along each movement path',()=>{
  // Conservative horizontal rectangles enclose even the largest supported model.
  const length=4.8,wing=4.15
  const pos=new Vector3(),heading=new Vector3()
  for(const level of [1,2,3] as const)for(const id of gateIds){
    const paths=movementPaths(id,['A2','A3','B1','B3'],level)
    for(const [phase,path] of paths)for(let step=0;step<=100;step++){
      const t=step/100
      path.getPointAt(t,pos);path.getTangentAt(t,heading)
      let yaw=-Math.atan2(heading.z,heading.x)
      if(phase==='PUSHBACK')yaw=stands[id].heading
      if(phase==='TAXI_TO_RUNWAY'&&t<.2)yaw=stands[id].heading-Math.PI*t/.2
      for(const parked of gateIds){
        if(parked===id)continue
        const other=stands[parked],axes=[yaw,yaw+Math.PI/2,other.heading,other.heading+Math.PI/2]
        const apart=axes.some(axis=>{
          const span=(angle:number)=>length*Math.abs(Math.cos(axis-angle))+wing*Math.abs(Math.sin(axis-angle))
          return Math.abs((pos.x-other.x)*Math.cos(axis)-(pos.z-other.z)*Math.sin(axis))>span(yaw)+span(other.heading)
        })
        if(!apart)throw Error(id+' '+phase+' conflicts with '+parked+' at '+t)
      }
    }
  }
})
