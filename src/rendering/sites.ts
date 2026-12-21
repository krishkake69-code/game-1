import * as T from 'three'
import {workSite,type Site} from '../config/sites'
import type {Airport} from '../simulation/airport'
import {buildSeconds,blocked,type BuildJob} from '../simulation/building'
import {siteBatch,cream,navy,orange,glass} from './models'
import {pavement} from './airside'

const yellow='#ffbd35',steel='#546476',rubber='#23343b',timber='#cb8a4d',fill='#d4b582'
const unit=(n:number)=>Math.min(1,Math.max(0,n))
type Machine='truck'|'roller'|'dozer'|'digger'|'paver'|'crane'
export const stage=(p:number)=>p<.2?'prepare':p<.55?'foundation':p<.9?'assemble':'finish'

// Two lazy instance buffers, shared across sites. No worker owns geometry,
// a shadow caster, a clock or a callback. The save's remaining ticks drive poses.
export function worksites(scene:T.Scene){
  const plots=new WeakMap<BuildJob,Site>()
  const cursor=new T.Object3D(),paint=new T.Color()
  let boxes:ReturnType<typeof siteBatch>,wheels:ReturnType<typeof siteBatch>
  let ox=0,oz=0,base=0,p=0,time=0,detail=0,quiet=false
  function part(c:string,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,tilt=0,wheel=false){
    const batch=wheel?wheels:boxes
    if(batch.count>=batch.instanceMatrix.count||w<=0||h<=0||d<=0)return
    cursor.position.set(ox+x,base+y,oz+z)
    cursor.rotation.set(wheel?Math.PI/2:0,yaw,tilt,'YXZ')
    cursor.scale.set(w,h,d);cursor.updateMatrix()
    batch.setMatrixAt(batch.count,cursor.matrix)
    batch.setColorAt(batch.count++,paint.set(c))
  }
  function worker(x:number,z:number,task=0){
    const swing=quiet?0:Math.sin(time*6+task)
    part(orange,x,.7,z,.48,.58,.39)
    part(cream,x,.65,z,.5,.11,.41)
    part('#c08759',x,1.12,z,.34,.31,.33)
    part(yellow,x,1.32,z,.49,.18,.48)
    for(let i=-1;i<=1;i+=2){
      part(navy,x+.13*i,.24,z,.19,.46,.22,0,i*swing*.38)
      part(yellow,x+.33*i,.84+i*swing*.11,z,.14,.42,.2,0,.48*i+swing*.43)
    }
  }
  function pallet(x:number,y:number,z:number){
    part(timber,x,y+.085,z,1.6,.17,1.02)
    part('#c5d0cc',x,y+.41,z,1.44,.49,.95)
    for(let i=-1;i<=1;i+=2)part(steel,x+i*.43,y+.42,z,.12,.52,.98)
  }
  function truck(kind:Machine,x:number,z:number){
    const roller=kind==='roller',dig=kind==='digger'
    part(steel,x,.48,z,2.7,.41,1.34)
    part(yellow,x+.38,.94,z,1.01,.92,1.32)
    part(glass,x+.42,1.32,z,.96,.65,1.36)
    part(yellow,x+.4,1.72,z,1.21,.14,1.5)
    part(orange,x+.44,1.88,z,.17,.2,.18)
    for(let d=-1;d<=1;d+=2){
      part(rubber,x-.89,.4,z+d*.63,.39,.27,.39,0,0,true)
      if(!roller)part(rubber,x+.91,.4,z+d*.63,.39,.27,.39,0,0,true)
      if(detail>1)part(cream,x+1.37,.58,z+d*.45,.08,.16,.23)
    }
    if(roller){
      part('#8797a4',x+1.26,.52,z,.52,1.86,.52,0,0,true)
      part(yellow,x-.89,.87,z,1.14,.6,1.28)
    }else if(dig||kind==='crane'){
      const lift=quiet?.5:.5+.48*Math.sin(time*2.1)
      const angle=.5+lift*.62,h=1+2.15*Math.sin(angle),tip=x-.65-2.15*Math.cos(angle)
      part(yellow,(x-.65+tip)/2,(1+h)/2,z,2.32,.29,.35,0,-angle)
      part(steel,tip,h-.86,z,.14,1.72,.18)
      if(dig)part(orange,tip,h-1.68,z,.82,.48,1.15,0,-lift)
      else pallet(tip,h-2.29,z)
    }else if(kind==='dozer'){
      part(yellow,x-.86,.91,z,1.06,.72,1.29)
      part(orange,x+1.5,.46,z,.24,.86,2.22,0,-.23)
    }else{
      const tip=quiet?0:Math.max(0,Math.sin(time*1.7))
      part(yellow,x-.8,1.02+tip*.36,z,1.57,.7,1.63,0,tip*.52)
      part(kind==='paver'?pavement.runway:fill,x-.8,1.36+tip*.36,z,1.38,.23,1.44,0,tip*.52)
      if(kind==='paver')part(steel,x-1.53,.19,z,.46,.28,2.65)
    }
  }
  function crane(x:number,z:number){
    const beat=quiet?.24:(time/6)%1
    const angle=Math.sin(beat*Math.PI*2)*.32
    const dx=Math.cos(angle),dz=-Math.sin(angle)
    part(steel,x,.23,z,1.64,.44,1.5)
    for(let i=-1;i<=1;i+=2)part(yellow,x+i*.4,4.7,z,.16,9.4,.62)
    for(let i=0;i<9;i++)part(orange,x,i+.64,z,1.28,.14,.46,0,i%2?.86:-.86)
    part(yellow,x+2.46*dx,8.7,z+2.46*dz,9.4,.41,.45,angle)
    part(steel,x-1.74*dx,8.34,z-1.74*dz,1.11,.91,.93,angle)
    part(glass,x+.68*dx,8,z+.68*dz,1.15,.98,.95,angle)
    const reach=4.5+1.35*Math.cos(beat*Math.PI*2),u=x+reach*dx,v=z+reach*dz
    const length=1.25+(p<.38?4.7:1.35)*(.5+.5*Math.cos(beat*Math.PI*2))
    part(navy,u,8.5-length/2,v,.078,length,.078)
    part(orange,u,8.46-length,v,.31,.4,.33)
    pallet(u,7.68-length,v)
    part(orange,u,8.05-length,v,1.65,.22,1.03)
  }
  function land(w:number,d:number){
    const reach=unit((p-.12)/.83),edge=-w/2+w*reach
    // A caisson, sand fill and graded top advance behind the working pontoon.
    const graded=unit((p-.4)/.56)
    part('#ae9168',-w/2+w*reach/2,-.63,0,w*reach,1.21,d)
    part(fill,-w/2+w*reach/2,.002,0,w*reach,.05,d)
    part('#98b875',-w/2+w*graded/2,.044,0,w*graded,.035,d)
    const barge=Math.max(-w/2+6,Math.min(w/2-6,edge))
    part(navy,barge,-.39,0,11.6,1.36,8.6)
    part(orange,barge,.29,0,11.65,.23,8.65)
    part('#adb9ae',barge,.47,0,11.56,.15,8.56)
    base+=.55
    const phase=stage(p)
    if(p<.985)truck(phase==='prepare'?'truck':phase==='foundation'?'digger':p<.8?'dozer':'roller',barge+1+Math.sin(time)*1.36,-1.64)
    if(detail&&p<.92)truck(p<.55?'dozer':'truck',barge-1.3+Math.cos(time),1.43)
    if(p<.97)worker(barge+3.72,2.12)
    if(detail>1)pallet(barge-4,0,2.4)
    base-=.55
  }
  function pave(w:number,d:number){
    const foundation=unit((p-.05)/.48),surface=unit((p-.28)/.57)
    part(fill,0,-.59,0,w,1.22,d+.26)
    part('#9a9b90',(foundation-1)*w/2,.05,0,w*foundation,.055,d)
    part(pavement.runway,(surface-1)*w/2,.105,0,w*surface,.055,d)
    const travel=quiet?0:Math.sin(time*1.7)
    base+=.14
    const pos=w>10?(w-5)*((p<.28?foundation:p<.85?surface:unit((p-.85)/.15))-.5):travel*.96
    if(p<.98)truck(p<.28?'truck':p<.66?'paver':'roller',pos,-1.35)
    if(detail&&w>10&&p>.32&&p<.8)truck('roller',Math.max(-w/2+2,pos-4),1.55)
    if(p<.96)worker(w>10?pos+1.9:1.96,1.63)
    if(p>.86)for(let x=-w/2+1.6;x<w/2-1&&x<w*(unit((p-.86)/.12)-.5);x+=3)
      part(cream,x,.03,0,1.63,.025,.14)
    base-=.14
  }
  function structure(w:number,d:number){
    const h=d>9?4.8:3.42,large=w>=10,sections=large?6:3
    part('#b39975',0,-.5,0,w,1.18,d)
    if(p>.12)part('#bbc6be',0,.17,0,w,.17,d)
    const front=d*.32,span=w/sections
    for(let i=0;i<=sections;i++){
      const x=-w/2+i*span
      if(p>.18+i*.24/sections){
        part(steel,x,h/2,front,.17,h,.19)
        part(steel,x,h/2,-front,.17,h,.19)
        part(orange,x,h,0,.19,.19,front*2+.2)
      }
      if(!i)continue
      const at=x-span/2
      if(p>.41+i*.27/sections){
        part(cream,at,h/2,-front,span-.12,h,.18)
        part(cream,at,.51,front,span-.12,.92,.18)
        part(cream,at,h-.38,front,span-.12,.74,.18)
      }
      if(p>.69+i*.16/sections)part(navy,at,h+.17,0,span-.04,.21,d*.86)
      if(p>.85+i*.1/sections)part(glass,at,h/2,front,span-.18,h-.94,.21)
    }
    if(p>.92){
      part(navy,0,1.08,front+.18,w*.33,2.16,.19)
      for(let i=-1;i<=1;i+=2)part(glass,i*w*.075,1.03,front+.3,w*.138,1.85,.08)
      part(orange,0,2.23,front+.21,w*.38,.17,.45)
    }
    if(p<.86){
      if(large)crane(-w/2+1.52,0)
      else truck('crane',.72,-.44)
      if(detail){
        for(let i=1;i<=2;i++)part(timber,0,i*1.36,front+.28,w,.1,.34)
        for(let i=-1;i<=1;i+=2)part(steel,i*(w/2-.3),1.7,front+.56,.1,3.4,.1)
      }
    }
    if(p<.97)worker(Math.sin(time)*w*.24,front+.63)
  }
  function small(gate:boolean,w:number){
    if(gate){
      if(!base)part(fill,0,-.49,0,w,1.05,6.4)
      if(p>.13)part(pavement.apron,0,.055,0,w*unit((p-.13)/.53),.19,6)
      if(p>.7)part(pavement.guide,0,.17,0,.16,.03,5.6)
      base+=.16
      if(p<.95)truck(p<.5?'truck':'roller',Math.sin(time)*2,-.95)
      if(p<.98)worker(-3.85,1.3)
      if(detail)pallet(3.8,0,1.8)
      base-=.16
    }else{
      part(steel,0,.2,0,2.45,.36,1.47)
      if(p>.2)part(cream,0,.74,0,2.26,.8,1.29)
      if(p>.54)part(glass,0,1.39,0,2.15,.5,1.08)
      if(p>.86)part(orange,0,1.73,0,2.42,.19,1.41)
      worker(Math.sin(time*2)*.84,1.29)
      if(detail)pallet(-1.28,0,-1.48)
    }
  }
  function assemble(site:Site,x:number){
    ox=x;oz=site.z;base=site.y
    const {kind,width:w,depth:d}=site
    if(kind==='land')land(w,d)
    else if(kind==='paving')pave(w,d)
    else if(kind==='structure'&&base>0){
      // Improvements install roof equipment on the existing depot.
      for(let i=0;i<Math.floor(p*7);i++)part(glass,-3+i,0,0,.92,.2,d*.72)
      worker(3.65,Math.sin(time)*2)
      if(p<.9)pallet(-3.6,0,3.6)
    }else if(kind==='structure')structure(w,d)
    else small(kind==='gate',w)
    // The striped barricade doubles as a physical progress gauge.
    const z=d/2-.33
    if(kind==='land')part(navy,0,-.45,z,4.5,1.12,1.22)
    else if(kind==='gate'&&!base)part(steel,0,-.1,z,3.72,.32,.45)
    for(let i=-1;i<=1;i+=2)part(orange,i*1.59,.59,z,.17,1.1,.21)
    part(cream,0,.93,z,3.3,.38,.2)
    part('#119781',-1.55+1.55*p,.93,z,3.1*p,.25,.25)
  }
  let last=-1,priorCount=0,priorQuality=0,priorQuiet=false
  return (s:Airport,alpha=0,quality=32,reduced=false,visible?:(x:number,z:number,r:number)=>boolean,viewChanged=false)=>{
    if(!s.construction){
      if(boxes)boxes.visible=wheels.visible=false
      last=-1;return
    }
    if(!boxes){
      boxes=siteBatch(4096);wheels=siteBatch(480)
      scene.add(boxes,wheels)
    }
    const now=s.elapsed+alpha,frame=Math.floor(now*(reduced?.5:quality<=16?1:2))
    if(frame===last&&priorCount===s.construction.length&&priorQuality===quality&&priorQuiet===reduced&&!viewChanged)return
    last=frame;priorCount=s.construction.length;priorQuality=quality;priorQuiet=quiet=reduced
    boxes.count=wheels.count=0
    let nearby=0
    for(const job of s.construction){
      if(blocked(s,job.id))continue
      let site=plots.get(job)
      if(!site){site=workSite(s,job.id);plots.set(job,site)}
      const radius=Math.max(9,Math.hypot(site.width,site.depth)/2+3)
      const first=!visible||visible(site.x,site.z,radius)
      const second=site.mirror!==undefined&&(!visible||visible(site.mirror,site.z,radius))
      if(!first&&!second)continue
      const total=buildSeconds(job.id)*10
      p=unit(1-(job.left-alpha)/total)
      detail=nearby++>=6||quality<=16?0:quality>=56?2:1
      time=reduced?0:(total-job.left+alpha)*.1
      if(first)assemble(site,site.x)
      if(second)assemble(site,site.mirror!)
    }
    function upload(batch:typeof boxes){
      batch.visible=batch.count>0
      if(!batch.visible)return
      for(const data of [batch.instanceMatrix,batch.instanceColor!]){
        data.clearUpdateRanges();data.addUpdateRange(0,batch.count*data.itemSize);data.needsUpdate=true
      }
      batch.computeBoundingSphere()
    }
    upload(boxes);upload(wheels)
  }
}
