import {bay,inboundTime,towTime,type Visit} from '../simulation/visits'
import {ground,stands,type Gate} from '../config/airfield'
import {runways,type RunwayLevel} from '../config/runway'
import {Kit,cream,navy,orange} from './models'
import * as T from 'three'

export function serviceBay(k:Kit){
  const {x,z,width,depth,door}=bay
  k.box('#c9b18e',x,-.57,z,width+.75,1.12,depth+.65)
  k.box('#99aaa7',x,.06,z,width,.12,depth)
  for(const side of [-1,1]){
    k.box(cream,x+side*(width/2+.12),2.05,z,.24,4.1,depth)
    k.box(orange,x+side*5.12,1.96,door,.2,3.92,.25)
  }
  k.box(cream,x,2.05,z-depth/2,width,4.1,.22)
  k.box(navy,x,4.13,z,width+.8,.32,depth+.45)
  for(let j=-5;j<=5;j++)k.box(cream,x+j,4.38,z,.96,.21,depth+.4,0,.035)
  for(const side of [-1,1])k.box('#64949e',x+side*3,4.52,z,2.65,.12,7.8)
  const shutter=new Kit()
  for(let n=0;n<10;n++)shutter.box('#7ca1a2',0,.2+n*.39,0,10,.37,.16)
  const group=shutter.finish()
  group.position.set(x,0,door)
  return group
}
const half=Math.PI/2,{east,west}=ground
// Time-keyed tow poses keep the entire airframe clear of the doorway while turning.
// The service ferry uses the main strip and east exit. B2 returns via the west turn.
type Pose=[number,number,number,number,number]
const arrivals=new Map<number,Pose[]>(),departures=new Map<Gate,Pose[]>()
function inbound(level:RunwayLevel){
  const old=arrivals.get(level)
  if(old)return old
  const offset=runways[level].extension
  const points:Pose[]=[[0,-49-offset,8,5,0],[40,-28-offset,.16,5,0],[96,16,.16,5,0],
    [99,east-.5,.16,4.5,half/2],[102,east,.16,3,half],[109,east,.16,-1,half],[116,bay.x,.16,-3.7,half],[125,bay.x,.16,-3.7,half],[165,bay.x,.16,bay.z,half]]
  arrivals.set(level,points)
  return points
}
function outbound(g:Gate){
  const old=departures.get(g)
  if(old)return old
  const {x,z,heading}=stands[g],end=towTime(g)
  const points:Pose[]=[[0,bay.x,.16,bay.z,half],[10,bay.x,.16,bay.z,half],[32,bay.x,.16,-3.7,half]]
  if(g==='B2')points.push([39,east,.16,-3.7,0],[44,east,.16,-2,-half],[51,east,.16,3,-half],[55,east-.5,.16,4.5,-half*1.5],[58,16,.16,5,-Math.PI],[end-40,-22,.16,5,-Math.PI],[end-36,west+.5,.16,4.5,-half*2.5],[end-32,west,.16,3,-half*3],[end-24,west,.16,-1.7,-half*3],[end-20,west+.5,.16,-3.2,-half*3.5],[end-15,-22,.16,-3.7,-2*Math.PI])
  else if(g!=='A1')points.push([40,bay.x,.16,-3.7,0],[end-20,x,.16,-3.7,0],[end-14,x,.16,-3.7,half])
  else points.push([40,bay.x,.16,-3.7,Math.PI])
  points.push([end,x,.16,z,g==='B2'?-2*Math.PI:heading])
  departures.set(g,points)
  return points
}
export function placeServicePlane(obj:T.Object3D,v:Visit,g:Gate,level:RunwayLevel,alpha:number){
  const entering=v.stage==='in',points=entering?inbound(level):outbound(g)
  const t=(entering?inboundTime:towTime(g))-v.ticks+alpha
  let i=1
  while(i<points.length-1&&points[i][0]<t)i++
  const a=points[i-1],b=points[i],p=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])))
  obj.position.set(a[1]+p*(b[1]-a[1]),a[2]+p*(b[2]-a[2]),a[3]+p*(b[3]-a[3]))
  obj.rotation.set(0,a[4]+p*(b[4]-a[4]),0)
  return entering?Math.max(0,Math.min(1,(t-115)/10,(inboundTime-t)/10)):Math.max(0,Math.min(1,t/10,(40-t)/8))
}
