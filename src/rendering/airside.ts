import {bay} from '../simulation/visits'
import {gateIds,stands} from '../config/airfield'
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
for(const g of gateIds){
  const {x,z}=stands[g]
  lane(x,z,x,z)
}
export function clearForPlanting(x:number,z:number,r:number){
  return zones.every(([left,right,back,front])=>x+r<left||x-r>right||z+r<back||z-r>front)
}

// A continuous 4.5-wide taxi spine. Each parcel ends exactly at the next seam.
export const spine={base:[-7.9,bay.x+bay.width/2],east:[bay.x+bay.width/2,57.5],harbor:[57.5,91],bank:[91,96],crown:[96,161],logistics:[161,192]} as const
export function paveSpine(k:Kit,[a,b]:readonly [number,number]){
  k.box(pavement.taxi,(a+b)/2,.09,-3.7,b-a,.12,4.5)
  k.box(pavement.guide,(a+b)/2,.17,-3.7,b-a,.025,.14)
}
export function serviceRoad(k:Kit,x:number,z:number,u:number,v:number){
  const length=Math.hypot(u-x,v-z),turn=-Math.atan2(v-z,u-x)
  k.box(pavement.road,(x+u)/2,.055,(z+v)/2,length,.12,1.6,turn)
  for(let i=1;i<length-.5;i+=2.6)k.box('#fff4dc',x+i*(u-x)/length,.13,z+i*(v-z)/length,1.1,.018,.1,turn)
}
