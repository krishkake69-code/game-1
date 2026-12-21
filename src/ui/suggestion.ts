import {visitStatus} from '../simulation/visits'
import type {Airport} from '../simulation/airport'
import {clock,type Gate} from '../simulation/infrastructure'
import {setHidden,setText} from './dom'
import {icon} from './icons'
import {caption,worldActions,type Action} from './worldActions'

interface Position{x:number;y:number}
interface Area{left:number;top:number;right:number;bottom:number;w:number;h:number}
interface Projection{
  project:(x:number,z:number)=>Position
  planePoint:(gate:Gate)=>Position|undefined
}
export interface Box{left:number;top:number;width:number;height:number}
export function intersects(a:Box,b:Box){
  return a.left<b.left+b.width+5&&a.left+a.width+5>b.left&&a.top<b.top+b.height+5&&a.top+a.height+5>b.top
}
// Try both sides of the anchor. Leave the center free for panning even when clamped.
export function positionPin(box:Box,px:number,py:number,area:Area,occupied:readonly Box[]){
  box.left=Math.max(area.left,Math.min(area.right-box.width,px-box.width/2))
  if(box.left+box.width>area.right)return false
  for(let side=0;side<2;side++){
    box.top=side===0?py-box.height-18:py+20
    if(box.top<area.top||box.top+box.height>area.bottom)continue
    if(box.top<area.h/2&&box.top+box.height>area.h/2&&box.left<area.w/2&&box.left+box.width>area.w/2)continue
    let clear=true
    for(let j=0;j<occupied.length;j++)if(intersects(box,occupied[j])){clear=false;break}
    if(clear)return true
  }
  return false
}
// One reusable layer. Measure edges only on layout changes, project into CSS pixels on camera moves.
export function setupSuggestion(s:Airport,open:(action:Action)=>void,world:Projection){
  const first=document.getElementById('suggest')!,key='seabrook.hideSuggestion'
  let dismissed=false,pointer=-1,x=0,y=0,pressed:Action|undefined
  try{dismissed=localStorage.getItem(key)==='yes'}catch{/* session only */}
  const slots=Array.from({length:3},(_,i)=>{
    const pin=i?document.createElement('aside'):first
    if(i){pin.innerHTML='<button aria-haspopup="dialog"></button>';pin.hidden=true;pin.dataset.hud='';first.after(pin)}
    pin.classList.add('worldPin')
    const button=pin.querySelector('button')!
    button.innerHTML='<i></i><span></span><small></small>'
    const slot={pin,button,anchor:-1,art:button.querySelector('i')!,label:button.querySelector('span')!,price:button.querySelector('small')!,
      box:{left:-1,top:-1,width:i?152:198,height:50},item:undefined as Action|undefined}
    button.onpointerdown=e=>{pointer=e.isPrimary?e.pointerId:-1;x=e.clientX;y=e.clientY;pressed=slot.item}
    button.onpointermove=e=>{if(e.pointerId===pointer&&Math.hypot(x-e.clientX,y-e.clientY)>6)pointer=-1}
    button.onpointercancel=()=>{pointer=-1}
    button.onclick=e=>{
      const a=slot.item
      if(a&&(!e.detail||pointer>=0&&pressed===a&&Math.hypot(x-e.clientX,y-e.clientY)<=6))open(a)
      pointer=-1
    }
    return slot
  })
  window.addEventListener('pointerdown',e=>{if(!e.isPrimary)pointer=-1},true)
  document.getElementById('dismissTip')!.onclick=()=>{
    dismissed=true;refresh()
    try{localStorage.setItem(key,'yes')}catch{/* storage optional */}
  }
  document.getElementById('guideReplay')!.addEventListener('click',()=>{
    dismissed=false
    try{localStorage.removeItem(key)}catch{/* storage optional */}
  })
  const hud=document.getElementById('game')!
  const guide=document.getElementById('guide')!,tools=document.getElementById('cameraMenu')!
  const area:Area={left:0,right:0,top:0,bottom:0,w:0,h:0},occupied:Box[]=[]
  let limit=3
  function measure(){
    const w=area.w=hud.clientWidth,h=area.h=hud.clientHeight
    const resources=document.getElementById('resources')!.getBoundingClientRect()
    const time=document.getElementById('timeTools')!.getBoundingClientRect(),actions=document.getElementById('actions')!.getBoundingClientRect()
    const hint=guide.getBoundingClientRect(),camera=document.getElementById('cameraTools')!.getBoundingClientRect()
    area.left=resources.left;area.right=time.right
    area.top=Math.max(resources.bottom,hint.bottom)+8;area.bottom=actions.top-12
    const spare=w*h*.30-resources.width*resources.height-time.width*time.height-actions.width*actions.height-hint.width*hint.height-camera.width*camera.height
    limit=tools.hidden?Math.max(0,Math.min(3,1+Math.floor((spare-198*50)/(152*50)))):0
    place()
  }
  let items:Action[]=[],lastPhase=''
  const bounds=new ResizeObserver(measure)
  for(const element of [hud,guide,tools])bounds.observe(element)
  measure()
  function refresh(){
    items=dismissed?[]:worldActions(s)
    for(let n=0;n<slots.length;n++){
      const slot=slots[n],old=slot.item,item=items[n]
      if(!item){if(old)delete slot.pin.dataset.action;slot.item=undefined;setHidden(slot.pin,true);continue}
      if(!old||old.key!==item.key||old.gate!==item.gate||old.tail!==item.tail||old.cost!==item.cost||old.label!==item.label||old.room?.slot!==item.room?.slot||old.room?.terminal!==item.room?.terminal){
        slot.item=item
        slot.pin.dataset.action=item.key
        slot.art.innerHTML=icon(item.icon)
        setText(slot.label,item.label)
      }
      setText(slot.price,caption(item,s.cash))
    }
  }
  function sample(force:boolean){
    // Track changes at the gate between receipts, including the end of repairs.
    let phase=s.construction?s.construction.length+'/'+Math.floor(s.elapsed/10):''
    for(const a of s.fleet)if(a.gate&&(a.condition<50||a.grounded))phase+=a.id+':'+clock(s,a.gate).phase+!!a.shop+(a.visit?visitStatus(a):'')
    if(force||lastPhase!==phase){lastPhase=phase;refresh()}
  }
  function place(){
    if(!items.length)return
    occupied.length=0
    for(let n=0;n<slots.length;n++){
      const slot=slots[n],a=slot.item
      if(!a)continue
      if(n>=limit){setHidden(slot.pin,true);continue}
      const p=a.key==='repair'?world.planePoint(a.gate!):world.project(a.x,a.z)
      if(!p||p.x< -1||p.x>1||p.y< -1||p.y>1){setHidden(slot.pin,true);continue}
      const box=slot.box,ox=box.left,oy=box.top
      const px=Math.round((1+p.x)*area.w/2),py=Math.round((1-p.y)*area.h/2)
      const visible=positionPin(box,px,py,area,occupied)
      if(visible)occupied.push(box)
      if(visible&&(slot.pin.hidden||ox!==box.left||oy!==box.top||slot.anchor!==px)){
        slot.anchor=px
        slot.pin.style.transform='translate('+box.left+'px,'+box.top+'px)'
        slot.pin.style.setProperty('--tip',Math.min(box.width-10,Math.max(10,px-box.left))+'px')
        slot.pin.classList.toggle('below',box.top>py)
        slot.pin.classList.add('onMap')
      }
      setHidden(slot.pin,!visible)
    }
  }
  return {sample,place}
}
