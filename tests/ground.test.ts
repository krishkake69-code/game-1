import {expect,it,vi} from 'vitest'
import * as T from 'three'
import {gateIds,stands,ground,type Gate} from '../src/config/airfield'
import {pavement} from '../src/rendering/airside'
import {airfield} from '../src/rendering/island'
import {concourse} from '../src/rendering/concourse'
import {eastApron} from '../src/rendering/eastApron'
import {soundBank} from '../src/rendering/sound'
import {crownDistrict} from '../src/rendering/crown'
import {aircraft,disposeAircraft} from '../src/rendering/models'
import {groundHeading,movementPaths} from '../src/rendering/world'
import {placeServicePlane} from '../src/rendering/service'
import {inboundTime,towTime} from '../src/simulation/visits'
import {initial,tick,type Airport} from '../src/simulation/airport'
import {models,type Model} from '../src/simulation/fleet'
import {hub,port} from './hub'
import {construct} from '../src/simulation/infrastructure'
import {fundSound} from '../src/simulation/traffic'
import {maximum} from './maximum'

type Rect={l:number,r:number,b:number,f:number,color:string}
function boxes(group:T.Group){
  const result:Rect[]=[],m=new T.Matrix4(),c=new T.Color(),box=new T.Box3()
  group.updateMatrixWorld()
  group.traverseVisible(o=>{
    if(!(o instanceof T.InstancedMesh)||!o.instanceColor)return
    o.geometry.computeBoundingBox()
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);m.premultiply(o.matrixWorld)
      o.getColorAt(i,c)
      box.copy(o.geometry.boundingBox!).applyMatrix4(m)
      if(box.max.y<.075||box.max.y>.16)continue
      result.push({l:box.min.x,r:box.max.x,b:box.min.z,f:box.max.z,color:'#'+c.getHexString()})
    }
  })
  return result
}
function plan(s:Airport,verifySupport=false){
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillText(){}})})})
  try{
    const home=airfield(),a=concourse(),east=eastApron(),sound=soundBank(),crown=crownDistrict()
    home.extendRunway((s.infrastructure.runway!-1)*7||0);a.sync(s);east.sync(s);sound.sync(s.infrastructure,false);crown.sync(s,0,true,false)
    const groups=[home,a,east,sound,crown].map(o=>o.group)
    const rects=groups.flatMap(boxes)
    if(verifySupport){
      const probe=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
      const surfaces=rects.filter(r=>Object.values(pavement).includes(r.color)&&r.color!==pavement.guide)
      for(const r of surfaces){
        for(const x of [r.l+.04,(r.l+r.r)/2,r.r-.04])for(const z of [r.b+.04,(r.b+r.f)/2,r.f-.04]){
          probe.ray.origin.set(x,.045,z)
          if(!probe.intersectObjects(groups,true).some(h=>h.point.y>=-.2))throw Error('Unsupported surface '+r.color+' at '+x+','+z)
        }
      }
    }
    return rects
  }finally{vi.unstubAllGlobals()}
}
const contains=(r:Rect,x:number,z:number)=>x>=r.l-.0001&&x<=r.r+.0001&&z>=r.b-.0001&&z<=r.f+.0001
function tires(model:Model){
  const obj=aircraft('#278cc6',model),wheels:T.Vector3[]=[],m=new T.Matrix4()
  obj.traverse(o=>{
    if(!(o instanceof T.InstancedMesh)||!(o.geometry instanceof T.SphereGeometry))return
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m)
      if(m.elements[13]<.35)wheels.push(new T.Vector3().setFromMatrixPosition(m))
    }
  })
  disposeAircraft(obj)
  expect(wheels.length).toBeGreaterThanOrEqual(3)
  return wheels
}
it('places the real blue Sparrow nose wheel inside B2 with room for a heavy nose',()=>{
  const s=initial();s.secondGate=true
  const nose=stands.B2.x+Math.max(...tires('sparrow').map(p=>p.x))
  expect(nose).toBe(-12)
  const pad=plan(s).find(r=>r.color===pavement.apron&&contains(r,nose,stands.B2.z))!
  expect(pad.r-nose).toBeGreaterThan(4.7)
  expect(pad.b).toBeLessThan(stands.B2.z-4.15)
})
it('samples actual six-model landing gear on both strips, all stands, turns and service tows',()=>{
  const full=maximum();while(full.infrastructure.soundOrder)tick(full)
  expect(full.infrastructure.sound).toBe(3)
  const all=plan(full).filter(r=>[pavement.apron,pavement.runway,pavement.taxi].includes(r.color))
  const wheels=(Object.keys(models) as Model[]).flatMap(tires)
  const pose=new T.Object3D(),tangent=new T.Vector3()
  const gates=gateIds.filter(g=>g!=='A1'&&g!=='B2')
  function check(g:Gate,label:string){
    const {x,z}=pose.position,cos=Math.cos(pose.rotation.y),sin=Math.sin(pose.rotation.y)
    // Project the largest airframe onto both pairs of axes, including tug turns.
    const yaw=pose.rotation.y
    for(const id of gateIds){
      if(id===g)continue
      const other=stands[id],dx=x-other.x,dz=z-other.z
      if(dx*dx+dz*dz>169)continue
      const separate=[yaw,yaw+Math.PI/2,other.heading,other.heading+Math.PI/2].some(axis=>{
        const radius=(a:number)=>4.8*Math.abs(Math.cos(a-axis))+4.15*Math.abs(Math.sin(a-axis))
        return Math.abs(dx*Math.cos(axis)-dz*Math.sin(axis))>radius(yaw)+radius(other.heading)
      })
      if(!separate)throw Error(label+' wing conflict at '+id)
    }
    for(const w of wheels){
      const u=x+w.x*cos+w.z*sin,v=z-w.x*sin+w.z*cos
      if(!all.some(r=>contains(r,u,v)))throw Error(label+' unpaved wheel '+u+','+v)
    }
  }
  for(const g of gateIds){
    for(const sound of [false,true]){
      if(sound&&(g==='A1'||g==='B2'))continue
      for(const [phase,c] of movementPaths(g,gates,3,sound)){
        for(let i=0;i<=400;i++){
          const p=i/400
          c.getPointAt(p,pose.position)
          if(pose.position.y>.16001)continue
          pose.rotation.y=groundHeading(phase,stands[g].heading,p,c.getTangentAt(p,tangent))
          check(g,g+phase+' '+i)
        }
      }
    }
    for(const stage of ['in','out'] as const){
      const total=stage==='in'?inboundTime:towTime(g)
      for(let i=0;i<=total*4;i++){
        placeServicePlane(pose,{stage,booked:0,ticks:total-i/4},g,3,0)
        if(pose.position.y<=.16001)check(g,g+stage+' '+i)
      }
    }
  }
})
it('connects service road and taxiway edges as the districts open',()=>{
  for(const setup of [initial,hub,maximum]){
    const s=setup(),all=plan(s),roads=all.filter(r=>r.color===pavement.road)
    const seen=new Set([roads[0]])
    for(const a of seen)for(const b of roads){
      if(a.l<=b.r+.001&&b.l<=a.r+.001&&a.b<=b.f+.001&&b.b<=a.f+.001)seen.add(b)
    }
    expect(seen.size).toBe(roads.length)
    for(let x=0;x<(s.infrastructure.logistics?192:s.infrastructure.harbor?91:24);x+=.2)
      if(!all.some(r=>contains(r,x,ground.spineZ)))throw Error('unconnected at '+x)
  }
})

it('supports pavement corners and centers with shore, reclaimed ground or decking',()=>{
  const start=initial()
  plan(start,true)
  start.cash=50000;start.level=2;start.secondGate=true
  expect(construct(start,'east')).toBe(true)
  plan(start,true)
  const developed=hub()
  plan(developed,true)
  expect(fundSound(developed,'bank')).toBe(true)
  plan(developed,true)
  expect(fundSound(developed,'pave')).toBe(true)
  plan(developed,true)
  plan(port(),true);plan(maximum(),true)
})
