import {bay} from '../simulation/visits'
export {spine} from '../config/airfield'
import {ground,gateIds,stands} from '../config/airfield'
import {runways} from '../config/runway'
import {taxiGraph} from '../simulation/taxiway'
import type {Kit} from './models'

// Reserve the ultimate footprint at planting time. Trees never need relocating
// when a parcel opens. The extra margin covers wing sweep through taxi turns.
export const pavement={runway:'#46545b',taxi:'#758889',apron:'#99aaa7',road:'#52676a',guide:'#ffda81'}
const graph=taxiGraph(gateIds.filter(g=>g!=='A1'&&g!=='B2'))
const zones:number[][]=[]
function lane(x:number,z:number,u:number,v:number,clearance=5.2){
  zones.push([Math.min(x,u)-clearance,Math.max(x,u)+clearance,Math.min(z,v)-clearance,Math.max(z,v)+clearance])
}
for(const [id,links] of graph.links)for(const {to} of links)
  if(id<to)lane(...graph.nodes[id],...graph.nodes[to])
const end=31+runways[3].extension
lane(-end,5,end,5)
lane(65,22,155,22)
lane(bay.x,-3.7,bay.x,bay.z,5.7)
lane(14,-17.35,14,-21.25,1)
lane(14,-21.25,192,-21.25,1.5)
lane(14,-13,14,-17.35,1)
for(const g of gateIds){
  const {x,z}=stands[g]
  lane(x,z,x,z)
}
export function clearForPlanting(x:number,z:number,r:number){
  return zones.every(([left,right,back,front])=>x+r<left||x-r>right||z+r<back||z-r>front)
}

// Rectangles meet at shared edges. Where the shore falls away, a low causeway
// carries the full width of the road or aircraft lane down below sea level.
export const {spineZ,halfLane}=ground
export function deck(k:Kit,x:number,z:number,w:number,d:number){
  k.box('#bba986',x,-.58,z,w,1.14,d)
}
export function slab(k:Kit,color:string,l:number,r:number,back:number,front:number){
  k.box(color,(l+r)/2,.09,(back+front)/2,r-l,.12,front-back)
}
export function paveSpine(k:Kit,[a,b]:readonly [number,number]){
  deck(k,(a+b)/2,spineZ,b-a,2*halfLane+.38)
  slab(k,pavement.taxi,a,b,spineZ-halfLane,spineZ+halfLane)
  k.box(pavement.guide,(a+b)/2,.17,spineZ,b-a,.016,.14)
}
export function hold(k:Kit,x:number,z:number){
  k.box(pavement.guide,x,.184,z,4.9,.016,.13)
  for(let i=-4;i<=4;i++)k.box(pavement.guide,x+i*.55,.184,z+.26,.32,.016,.13)
}
export function lead(k:Kit,x:number,z:number,u:number,v:number){
  k.box(pavement.guide,(x+u)/2,.181,(z+v)/2,Math.hypot(x-u,z-v),.014,.14,-Math.atan2(v-z,u-x))
}
// Match the two-unit quadratic turns into the runway.
export function bend(k:Kit,x:number,z:number,sign:number){
  let a=x+sign*2,b=z
  for(let i=1;i<=6;i++){
    const t=i/6,u=x+sign*2*(1-t)**2,v=z-2*t*t
    lead(k,a,b,u,v);a=u;b=v
  }
}
export function homePad(k:Kit,west:boolean){
  const {east,apronBack,apronFront,split}=ground
  const center=west?stands.B2.x:stands.A1.x,turn=west?ground.west:east
  slab(k,pavement.apron,west?turn-halfLane:split,west?split:7,apronBack,apronFront)
  slab(k,pavement.taxi,turn-halfLane,turn+halfLane,west?apronFront:spineZ+halfLane,ground.mainZ-halfLane)
  lead(k,turn,spineZ+2.65,turn,3)
  hold(k,turn,1.12);bend(k,turn,ground.mainZ,west?1:-1)
  const toward=west?1:-1
  let a=turn+toward*2.65,b:number=spineZ
  if(west)lead(k,center,spineZ,a,b)
  else lead(k,center,spineZ,7,spineZ)
  for(let i=1;i<=7;i++){
    const t=i/7,u=turn+toward*2.65*(1-t)**2,v=spineZ+2.65*t*t
    lead(k,a,b,u,v)
    if(!west)lead(k,2*turn-a,b,2*turn-u,v)
    a=u;b=v
  }
  for(const side of [-1,1]){
    k.box('#fff4dc',center+side*5.9,.174,spineZ,.09,.015,8.4)
    k.box('#fff4dc',center,.174,spineZ+side*4.2,11.8,.015,.09)
    k.box(pavement.guide,center,.185,spineZ+side*.59,.14,.015,1)
  }
}
export function serviceRoad(k:Kit,x:number,z:number,u:number,v:number){
  const length=Math.hypot(u-x,v-z),turn=-Math.atan2(v-z,u-x)
  k.box('#bea984',(x+u)/2,-.57,(z+v)/2,length,1.16,1.85,turn)
  k.box(pavement.road,(x+u)/2,.055,(z+v)/2,length,.12,1.6,turn)
  for(let i=1;i<length-.5;i+=2.6)k.box('#fff4dc',x+i*(u-x)/length,.13,z+i*(v-z)/length,1.1,.018,.1,turn)
}
export function frontage(k:Kit,l:number,r:number){
  serviceRoad(k,l,ground.roadZ,r,ground.roadZ)
  k.box('#d8cba9',(l+r)/2,.071,-22.69,r-l,.16,1.16)
  for(let x=l+5;x<r-1;x+=14){
    for(let i=-2;i<=2;i++)k.box('#fff4dc',x+i*.25,.15,ground.roadZ,.12,.012,1.26)
  }
}
