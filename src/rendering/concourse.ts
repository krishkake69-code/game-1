import {pavement} from './airside'
import * as T from 'three'
import {Kit,cream,glass,navy,orange} from './models'
import type {Airport} from '../simulation/airport'
import type {Facility} from '../simulation/concourse'

const floor='#e4ddc6', green='#638f64', ink='#354f56', yellow='#efbc57'
function furniture(kind:Facility){
  const k=new Kit()
  if(kind==='kiosk'){
    for(const x of [-1.3,0,1.3]){
      k.box(cream,x,.95,0,.87,1.35,.84);k.box(glass,x,1.72,0,.73,.53,.2);k.box(navy,x,1.06,.46,.57,.12,.09)
      k.box(yellow,x,.29,1.15,.76,.05,.1)
    }
  }else if(kind==='baggage'){
    k.box(ink,0,.6,0,3.8,.65,1.85);k.box('#9ba8a4',0,.94,0,3.55,.09,1.6);k.box(navy,0,1.02,0,2.15,.13,.5)
    k.box(orange,-1.1,1.16,.42,.62,.4,.4);k.box(yellow,.85,1.12,-.52,.65,.32,.4)
  }else if(kind==='cafe'){
    k.box('#c47450',0,.81,-.68,3.5,1.14,.83);k.box(cream,0,1.43,-.68,3.65,.15,1)
    for(let i=0;i<7;i++)k.box(i%2?cream:orange,-1.52+i*.5,2.42,-.78,.5,.16,1.52)
    for(const x of [-1.2,1.2]){k.cyl(navy,x,1.64,-.9,.065,1.6);k.cyl(cream,x,.77,1.02,.53,.12);k.cyl(ink,x,.52,1.02,.1,.48)}
  }else if(kind==='security'){
    for(const x of [-1,1]){k.box(glass,x,1.2,0,.22,2.2,.7);k.box(navy,x,.7,1,.18,1,.18)}
    k.box('#7ac693',0,2.33,.42,1.35,.12,.06)
    for(const x of [-.66,0,.66])k.box(yellow,x,.36,-.84,.41,.08,.17)
    k.box(navy,0,2.32,0,2.3,.28,.8);k.box(cream,0,.45,1,2,.12,.95)
  }else if(kind==='restroom'){
    k.box(cream,0,1.1,0,3.4,1.9,1.9)
    for(const x of [-.9,.9])k.box(glass,x,1,.99,1.3,1.65,.08)
  }else if(kind==='restaurant'){
    k.box(orange,0,1,-1,3.8,1.4,.85);k.box(navy,0,2.4,-1,3.9,.3,1.3)
    for(const x of [-1.1,1.1]){k.cyl(cream,x,.83,.8,.62,.16);k.cyl(navy,x,.53,.8,.12,.6);k.box(orange,x,.48,1.7,.7,.55,.5)}
  }else if(kind==='immigration'){
    for(const x of [-1,1]){
      k.box(navy,x,.92,0,1.55,1.24,.95);k.box(glass,x,1.92,0,1.45,.8,.09)
      k.box(cream,x,2.44,0,1.65,.2,.65);k.box(green,x,2.48,.36,.52,.16,.06)
      k.box(ink,x-.35,1.45,.43,.56,.41,.1);k.box('#93d8e5',x-.35,1.47,.49,.44,.28,.04)
      k.box(yellow,x,.34,1.2,.82,.09,.12)
    }
  }else if(kind==='duty'){
    k.box(navy,0,1.25,-1,4,2,.6)
    for(const y of [.73,1.5])for(let n=0;n<7;n++)k.cyl(n%2?orange:cream,-1.5+n*.5,y,-.58,.14,.55)
    for(let n=-2;n<=2;n++)k.box(n%2?cream:orange,n*.64,1.35,.91,.46,.3,.41)
    k.box(yellow,0,2.42,-1,4,.32,1.15);k.box(glass,0,.8,.91,3,.9,.83)
  }else if(kind==='premium'){
    k.box('#b79a65',0,.32,0,4,.16,2.8);k.box(navy,-1.35,1.45,-.95,1,2.3,.3)
    for(const x of [-.8,.85]){k.box('#886c8f',x,.7,0,1.35,.6,1);k.box('#886c8f',x,1.08,-.48,1.35,.72,.2)}
  }else{
    for(const x of [-1.1,1.1])for(const z of [-.64,.64]){
      k.box(navy,x,.52,z,1.3,.5,.77);k.box(green,x,.92,z-.31,1.32,.56,.2)
    }
    k.cyl(cream,0,.65,0,.42,.62);k.oval(green,0,1.22,0,.76,.8,.7)
  }
  return k.finish()
}
function section(x:number){
  const k=new Kit()
  k.box('#c4ab83',x,-.42,-25,12,1.2,13)
  k.box(floor,x,.23,-25,12,.17,13)
  k.box('#85abac',x,.36,-25,12,.08,1.58)
  for(const dx of [-5.86,0,5.86])k.box(cream,x+dx,.36,-25,.13,.11,13)
  k.box(glass,x,.96,-31.46,12,1.33,.18);k.box(cream,x,1.69,-31.46,12,.17,.25)
  for(const dx of [-5.7,0,5.7]) k.box(cream,x+dx,1,-31.43,.16,1.53,.25)
  // Seaside viewing gallery with a scalloped canopy, benches and planters.
  for(const dx of [-4.5,-1.5,1.5,4.5]){
    k.box(navy,x+dx,.65,-30.58,1.85,.38,.56)
    k.box(green,x+dx,.95,-30.83,1.85,.47,.19)
    k.box(cream,x+dx,2.77,-30.65,2.94,.18,1.84,0,.065)
    k.cyl(navy,x+dx-1.24,1.5,-31.05,.072,2.44)
  }
  for(const dx of [-5.53,5.53])for(const z of [-26.31,-23.72]){
    k.cyl('#b99770',x+dx,.55,z,.36,.55,8)
    k.oval(green,x+dx,1,z,.67,.84,.67)
  }
  return k.finish()
}
function westStand(){
  const gate=new Kit()
  gate.box(pavement.apron,-19,.09,-3.7,12,.12,5.8);gate.box(pavement.taxi,-23,.09,.725,3.4,.12,3.05)
  gate.box(yellow,-23,.18,.65,.12,.02,8.7);gate.box(yellow,-18.55,.18,-3.7,9,.02,.13)
  for(let i=-2;i<=2;i++)gate.box(yellow,-23+i*.54,.19,1.7,.38,.025,.15)
  gate.box(yellow,-23,.19,1.43,3,.025,.12)
  gate.box(cream,-11.3,1.34,-7.1,4,1.42,1.2);gate.box(glass,-11.3,1.43,-6.47,3.65,.66,.11)
  gate.box(navy,-11.3,2.11,-7.1,4.2,.14,1.4)
  return gate.finish()
}
export function concourse(){
  const group=new T.Group()
  group.add(section(-5))
  let pier:T.Group|undefined,stand:T.Group|undefined
  const bridge=new Kit()
  bridge.box(cream,-4,3.34,-16,2.05,.23,7.5);bridge.box(glass,-4,4.02,-16,1.9,1.22,7.5)
  bridge.box(navy,-4,4.7,-16,2.22,.15,7.8)
  bridge.box(cream,-4,2.27,-20.1,2.1,4,1.7);group.add(bridge.finish())
  const rooms=new Map<string,T.Group>()
  const placed:(T.Group|null)[]=Array(8).fill(null), keys:string[]=Array(8).fill(''), anim:number[]=Array(8).fill(1)
  let initialized=false
  function sync(s:Pick<Airport,'rooms'|'pier'|'secondGate'>,dt=0.016,reducedMotion=false){
    if(s.pier&&!pier){pier=section(7);group.add(pier)}
    if(s.secondGate&&!stand){stand=westStand();group.add(stand)}
    s.rooms.forEach((room,i)=>{
      const key=room?room.kind+room.turn+(room.level??1):''
      if(key!==keys[i]){
        const wasEmpty=!keys[i]
        keys[i]=key
        if(placed[i]){group.remove(placed[i]!);placed[i]!.traverse(obj=>{if(obj instanceof T.InstancedMesh)obj.dispose()});placed[i]=null}
        if(!room)return
        const level=room.level??1,style=room.kind+level
        if(!rooms.has(style)){
          const model=furniture(room.kind)
          if(level>1){
            const marks=new Kit()
            for(let n=0;n<level;n++)marks.box(yellow,-1+n*.5,.42,1.9,.35,.1,.18)
            model.add(marks.finish())
          }
          rooms.set(style,model)
        }
        const item=rooms.get(style)!.clone()
        item.position.set(-8+6*Math.floor(i/2),0,i%2?-22:-28)
        item.rotation.y=-room.turn*Math.PI/2
        anim[i]=initialized&&wasEmpty&&!reducedMotion?0:1
        item.scale.setScalar(.55+.45*anim[i])
        group.add(item);placed[i]=item
      }else if(placed[i]&&anim[i]<1){
        anim[i]=reducedMotion?1:Math.min(1,anim[i]+dt*2.4)
        const ease=1-(1-anim[i])**3
        placed[i]!.scale.setScalar(0.55+0.45*ease)
      }
    })
    initialized=true
  }
  return {group,sync}
}
