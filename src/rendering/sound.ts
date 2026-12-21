import {ground,spine} from '../config/airfield'
import {pavement,hold,bend,slab,deck} from './airside'
import * as T from 'three'
import {Kit,cream} from './models'
import {lettering} from './island'
import {strips} from '../simulation/traffic'
import type {Infrastructure} from '../simulation/infrastructure'

export function soundBank(){
  const group=new T.Group(),{x,z}=strips.sound
  group.position.set(x,0,z)
  const border=[[-49,-6],[-20,-7],[-18,-29.3],[-10,-29.3],[-5,-7],[46,-7],[51,-3],[51,4],[46,7],[-47,7],[-51,3]]
  const outline=new T.LineLoop(new T.BufferGeometry().setFromPoints(border.map(([a,b])=>new T.Vector3(a,-1,b))),
    new T.LineDashedMaterial({color:'#f5e3ac',dashSize:1,gapSize:.8}))
  outline.computeLineDistances();group.add(outline)
  let stage=0
  function sync(i:Infrastructure,preview:boolean){
    outline.visible=!i.bank&&(!!i.terminalB||preview)
    // An unowned parcel omits bank. Number(undefined) is NaN and never equals stage.
    const target=i.sound??(i.bank?1:0)
    if(stage===target)return false
    const k=new Kit()
    if(!stage){
      const shape=new T.Shape(border.map(([a,b])=>new T.Vector2(a,-b)))
      const shore=new T.ExtrudeGeometry(shape,{depth:1.1,bevelEnabled:false})
      shore.rotateX(-Math.PI/2)
      const bank=new T.Mesh(shore,new T.MeshStandardMaterial({color:'#d5bd95'}))
      bank.position.y=-1.16;group.add(bank)
      k.box('#90b777',0,-.04,0,97,.08,11)
      const l=spine.bank[0]-x,r=spine.bank[1]-x,branch=ground.sound-x,axis=ground.spineZ-z,w=ground.halfLane
      deck(k,(l+r)/2,axis,r-l,w*2+.2)
      deck(k,branch,axis/2,2*w+.4,-axis-2*w)
      slab(k,pavement.taxi,l,r,axis-w,axis+w)
      slab(k,pavement.taxi,branch-w,branch+w,axis+w,-w)
      k.box(pavement.guide,(l+r)/2,.17,axis,r-l,.016,.14)
      k.box(pavement.guide,branch,.18,(axis-2)/2,.14,.016,-axis-2)
      hold(k,branch,-4.1)
    }
    if(target>=2&&stage<2){
      k.box(pavement.runway,0,.05,0,76,.1,6.6)
      for(let a=-30;a<=30;a+=3)k.box(cream,a,.12,0,1.6,.02,.14)
      for(const b of [-1,1]){
        k.box(cream,0,.12,b*2.5,75,.02,.1)
        for(let a=-36;a<=36;a+=3)if(b===1||Math.abs(a+14)>3.5)k.cyl('#fff1a2',a,.19,b*3,.12,.22)
        for(let n=-3;n<=3;n++)k.box(cream,36*b,.12,n*.59,2,.025,.28)
        const sign=lettering(b===1?'27L':'09R',cream,3.6,2)
        sign.rotation.order='YXZ';sign.rotation.set(-Math.PI/2,b*Math.PI/2,0)
        sign.position.set(32.8*b,.13,0);group.add(sign)
      }
      for(const a of [-25,-20,20,25])for(const b of [-1.35,1.35])k.box(cream,a,.12,b,2.5,.02,.36)
      bend(k,ground.sound-x,0,1)
    }
    if(target===3)for(const side of [-1,1]){
      k.box(pavement.runway,side*41.5,.05,0,7,.1,6.6)
      for(const b of [-1,1]){
        k.box('#fce18e',41.5*side,.12,b*2.55,7,.025,.12)
        for(let n=39;n<=45;n+=2)k.cyl('#fc8651',side*n,.2,b*3,.13,.25)
        for(let n=39;n<45;n+=2){
          k.box('#ffe39c',n*side,.12,b,1.8,.02,.2,side*b*.65)
        }
      }
    }
    stage=target;group.add(k.finish());return true
  }
  return {group,sync}
}
