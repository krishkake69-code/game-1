import type {Model} from '../simulation/fleet'
import * as T from 'three'

// Fixed primitive catalog shared by the scene, cloned rooms and fleet portraits.
// Only instance/color buffers belong to an individual assembly.
const boxGeo=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,12,8)
const round=new Map<string,T.CylinderGeometry>()
const paint=new T.MeshStandardMaterial({roughness:.88,flatShading:true})

// Batch identical primitives, including per-instance paint, after assembly.
export class Kit {
  private parts = new Map<T.BufferGeometry,{matrix:T.Matrix4,color:T.Color}[]>()
  private dummy = new T.Object3D()
  put(g:T.BufferGeometry,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0) {
    this.dummy.position.set(x,y,z); this.dummy.scale.set(w,h,d); this.dummy.rotation.set(rx,ry,rz)
    this.dummy.updateMatrix()
    if(!this.parts.has(g)) this.parts.set(g,[])
    this.parts.get(g)!.push({matrix:this.dummy.matrix.clone(),color:new T.Color(c)})
  }
  box(c:string,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rz=0) {
    this.put(boxGeo,c,x,y,z,w,h,d,0,ry,rz)
  }
  oval(c:string,x:number,y:number,z:number,w:number,h:number,d:number) {
    this.put(sphere,c,x,y,z,w,h,d)
  }
  cyl(c:string,x:number,y:number,z:number,r:number,h:number,n=12,top=1) {
    const key=n+'/'+top
    if(!round.has(key)) round.set(key,new T.CylinderGeometry(top,1,1,n))
    this.put(round.get(key)!,c,x,y,z,r,h,r)
  }
  finish() {
    const group=new T.Group()
    for(const [geo,parts] of this.parts) {
      const mesh=new T.InstancedMesh(geo,paint,parts.length)
      mesh.matrixAutoUpdate=false
      parts.forEach((p,i)=>{mesh.setMatrixAt(i,p.matrix);mesh.setColorAt(i,p.color)})
      mesh.castShadow=true; mesh.receiveShadow=true;group.add(mesh)
    }
    return group
  }
}
export const navy='#164951', glass='#4f959f', cream='#fff4dc', orange='#fa7543'
// Alternating glass and ivory ribs follow a shallow arch, all in the box batch.
export function skylight(k:Kit,x:number,y:number,z:number,width:number,depth:number,rise:number){
  const step=width/12
  for(let i=0;i<12;i++){
    const t=(i-5.5)/6,h=y+rise*(1-t*t),slope=-4*rise*t/width
    const u=x+t*width/2,w=step*Math.hypot(1,slope),angle=Math.atan(slope)
    k.box(i===0||i===11?cream:'#4599aa',u,h,z,w+.02,.18,depth,0,angle)
    k.box(cream,u,h+.1,z,.115,.14,depth+.1,0,angle)
    for(const side of [-1,1])k.box(cream,u,h,z+side*depth*.5,w+.03,.31,.42,0,angle)
  }
}

export function aircraft(livery=orange,model:Model='sparrow') {
  if(model==='titan'){
    const k=new Kit()
    k.oval(cream,0,1.28,0,9.25,1.73,1.82)
    k.box(navy,-.1,1.17,0,6.1,1.19,1.63)
    k.oval(navy,3.28,1.65,0,1.6,.67,1.32)
    k.box(orange,-3.25,2,0,1.55,2.5,.22,0,.4)
    k.box(navy,-3.61,2.91,0,.91,.15,3.12)
    for(const sign of [-1,1]){
      k.box(cream,-3.54,2.61,sign*.12,.85,.21,.03,0,.4)
      k.box(orange,-1.23,1.54,sign*.82,1.86,.18,.05,0,-.23)
      k.box(cream,-.48,1.97,sign*2,1.85,.21,3.9,-sign*.22)
      k.box(orange,-.85,2.12,sign*3.79,1.21,.35,.19)
      k.box('#d3aa63',1.18,1.2,sign*.86,1.78,1,.12)
      for(let n=0;n<4;n++)k.box(navy,1.18,.84+n*.22,sign*.93,1.61,.053,.06)
      for(const d of [1.6,2.91]){
        k.oval(orange,.23,1.45,sign*d,1.61,.75,.75)
        k.oval(navy,.91,1.45,sign*d,.43,.56,.56)
      }
      for(const x of [-1.4,-.77,2.65]){
        k.oval(navy,x,.32,sign*.58,.6,.6,.23)
        k.box('#586670',x,.62,sign*.58,.13,.56,.13)
      }
    }
    return k.finish()
  }
  if(model!=='sparrow')return airliner(model,livery)
  const k=new Kit()
  k.oval(cream,0,1,0,7.1,1.04,1.05)
  k.box(livery,-.1,1.02,0,4.8,.12,1.04)
  k.oval(navy,2.35,1.3,0,1.6,.52,.94)
  k.oval('#fff8d0',3.45,.88,0,.22,.16,.18)
  for(const sign of [-1,1]){
    k.box(cream,-.35,.95,sign*1.9,1.48,.16,3.4,-sign*.19)
    k.box(livery,-.66,.97,sign*3.47,1.18,.18,.43,-sign*.19)
    k.box(livery,-.82,1.14,sign*3.64,.24,.32,.14,-sign*.19)
    k.oval(sign<0?'#e54b4b':'#49c46b',-.84,1.28,sign*3.65,.16,.14,.16)
    k.oval(navy,.28,.79,sign*1.55,1.9,.56,.56)
    k.oval(livery,.8,.79,sign*1.55,.68,.53,.53)
    k.oval('#20343d',1.085,.79,sign*1.55,.23,.38,.38)
    k.box('#586670',-.5,.46,sign*.49,.1,.48,.1)
    k.box(livery,-2.12,1.14,sign*.39,1.08,.18,.09,0,-.26)
    k.box(livery,-2.82,1.14,sign*.75,.79,.14,1.45,-sign*.24)
    for(let i=0;i<7;i++){
      const x=-1.5+i*.47,z=.52*Math.sqrt(.9-(x/3.55)**2)
      k.box(navy,x,1.16,sign*z,.22,.18,.075)
    }
    k.oval('#303c3c',-.5,.24,sign*.49,.44,.46,.18)
  }
  k.box(livery,-2.75,1.66,0,.84,1.65,.18,0,.34)
  k.box(cream,-2.85,1.89,0,.86,.2,.2,0,.34)
  k.box(navy,2,.5,0,.09,.53,.09)
  k.oval(navy,2,.23,0,.36,.43,.2)
  return k.finish()
}

function airliner(model:Exclude<Model,'sparrow'>,paint:string){
  const k=new Kit(),prop=model==='falcon',rear=model==='skyline',jumbo=model==='atlas'
  const length=prop?7.4:rear?8.1:jumbo?9.3:8.8, girth=prop?.97:rear?1.15:jumbo?1.62:1.38
  const wingHeight=prop?1.55:1.02,span=prop?3.2:jumbo?3.95:3.55
  k.oval(cream,0,1.18,0,length,girth,girth)
  k.box(paint,0,1.16,0,length*.72,.12,girth*.99)
  k.oval(navy,length*.34,1.44,0,1.42,.47,girth*.79)
  k.oval('#fff8d0',length*.47,.95,0,.24,.18,.2)
  if(jumbo)k.oval(cream,1.25,1.68,0,4.36,1.04,1.22)
  for(const sign of [-1,1]){
    const sweep=prop?.055:rear?.23:.34
    // Narrower outer panels retain the previous span and sweep.
    for(const half of [-1,1]){
      const reach=half*span*.25
      k.box(cream,-.5-reach*Math.sin(sweep),wingHeight,sign*(span*.52+reach*Math.cos(sweep)),
        (prop?1.03:1.68)*(half>0?.68:1),half>0?.14:.18,span*.5,-sign*sweep)
    }
    k.box(paint,-length*.29,1.39,sign*girth*.39,length*.17,.18,.1,0,-.38)
    k.box('#586670',-.55,.54,sign*.62,.12,.55,.12)
    k.box(cream,length*.25,1.26,sign*girth*.432,.28,girth*.5,.065)
    k.box(navy,length*.25,1.39,sign*girth*.46,.13,.14,.05)
    k.box(paint,-.5-span*sweep*.48,wingHeight+.09,sign*span,.75,prop?.14:.46,.17)
    if(!prop)k.box(paint,-.68-span*sweep*.48,wingHeight+.34,sign*(span+.04),.34,.44,.12,-sign*sweep)
    k.oval(sign<0?'#e54b4b':'#49c46b',-.68-span*sweep*.48,wingHeight+(prop?.16:.52),sign*(span+.04),.16,.14,.16)
    const engineZ=rear?.76:1.58,engineX=rear?-2.24:.45
    k.oval(paint,engineX,wingHeight-.23,sign*engineZ,prop?1.32:1.85,.6,.64)
    if(!prop)k.oval('#263638',engineX+.72,wingHeight-.23,sign*engineZ,.46,.46,.52)
    if(prop){
      k.box(navy,1.16,1.33,sign*engineZ,.09,1.45,.13)
      k.box(navy,1.16,1.33,sign*engineZ,.09,.13,1.45)
      k.oval(paint,1.21,1.33,sign*engineZ,.27,.23,.23)
    }
    if(jumbo)k.oval(navy,-.25,.78,sign*2.85,1.47,.52,.55)
    for(let i=0;i<(jumbo?12:9);i++){
      const x=-length*.27+i*.4,z=girth*.5*Math.sqrt(1-(2*x/length)**2-(.42/girth)**2)
      k.box(navy,x,1.39,sign*z,.2,.16,.075)
    }
    if(jumbo)for(let i=0;i<6;i++)k.box(navy,.4+i*.37,1.91,sign*.52,.17,.14,.09)
    k.box(cream,-length*.39,rear?2.56:1.42,sign*.89,1.03,.15,1.74,-sign*.24)
    k.oval(navy,-.55,.26,sign*.62,.5,.48,.23)
  }
  k.box(paint,-length*.37,1.94,0,1.11,1.93,.21,0,.35)
  k.box(cream,-length*.39,2.29,0,.94,.2,.23,0,.35)
  k.box(navy,length*.29,.57,0,.11,.6,.11)
  if(!prop)k.box(jumbo?'#f7bd53':navy,-length*.38,2.04,0,.94,.12,.24,0,.35)
  k.oval(navy,length*.29,.27,0,.43,.47,.25)
  return k.finish()
}
export function disposeAircraft(group:T.Group){
  group.traverse(obj=>{if(obj instanceof T.InstancedMesh)obj.dispose()})
}

// Moving construction parts reuse the static kit's paint and box buffers.
export function siteBatch(capacity:number,wheels=false){
  const key='8/1'
  if(wheels&&!round.has(key))round.set(key,new T.CylinderGeometry(1,1,1,8))
  const mesh=new T.InstancedMesh(wheels?round.get(key)!:boxGeo,paint,capacity)
  mesh.count=0;mesh.visible=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}
