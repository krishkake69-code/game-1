import type {Airport} from '../simulation/airport'
import {clock,type Gate} from '../simulation/infrastructure'
import {setHidden,setText} from './dom'
import {icon} from './icons'
import {caption,worldActions,type Action} from './worldActions'

interface Position{x:number;y:number}
interface Projection{
  project:(x:number,z:number)=>Position
  planePoint:(gate:Gate)=>Position|undefined
}
export interface Box{left:number;top:number;width:number;height:number}
export function intersects(a:Box,b:Box){
  return a.left<b.left+b.width+5&&a.left+a.width+5>b.left&&a.top<b.top+b.height+5&&a.top+a.height+5>b.top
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
    const slot={pin,button,art:button.querySelector('i')!,label:button.querySelector('span')!,price:button.querySelector('small')!,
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
  let w=0,h=0,left=0,right=0,top=0,bottom=0,limit=3
  function measure(){
    w=hud.clientWidth;h=hud.clientHeight
    const resources=document.getElementById('resources')!.getBoundingClientRect()
    const time=document.getElementById('timeTools')!.getBoundingClientRect(),actions=document.getElementById('actions')!.getBoundingClientRect()
    const hint=guide.getBoundingClientRect(),camera=document.getElementById('cameraTools')!.getBoundingClientRect()
    left=resources.left;right=time.right
    top=Math.max(resources.bottom,hint.bottom)+8;bottom=actions.top-12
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
      if(!item){slot.item=undefined;setHidden(slot.pin,true);continue}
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
    // Only parked low-condition aircraft change eligibility between transactions.
    let phase=''
    for(const a of s.fleet)if(a.gate&&(a.condition<50||a.grounded))phase+=a.id+':'+clock(s,a.gate).phase+!!a.shop
    if(force||lastPhase!==phase){lastPhase=phase;refresh()}
  }
  function place(){
    if(!items.length)return
    for(let n=0;n<slots.length;n++){
      const slot=slots[n],a=slot.item
      if(!a)continue
      if(n>=limit){setHidden(slot.pin,true);continue}
      const p=a.key==='repair'?world.planePoint(a.gate!):world.project(a.x,a.z)
      if(!p||p.x< -1||p.x>1||p.y< -1||p.y>1){setHidden(slot.pin,true);continue}
      const box=slot.box,ox=box.left,oy=box.top
      const px=Math.round((1+p.x)*w/2),py=Math.round((1-p.y)*h/2)
      box.left=Math.max(left,Math.min(right-box.width,px-box.width/2))
      box.top=py-68
      if(box.top<top||box.top<h/2&&box.top+box.height>h/2)box.top=py+20
      for(let j=0;j<n;j++)if(!slots[j].pin.hidden&&intersects(box,slots[j].box))box.top=py+20
      let blocked=box.top<top||box.top+box.height>bottom||box.left+box.width>right||
        (box.top<h/2&&box.top+box.height>h/2&&box.left<w/2&&box.left+box.width>w/2)
      for(let j=0;j<n;j++)if(!slots[j].pin.hidden&&intersects(box,slots[j].box))blocked=true
      if(!blocked&&(slot.pin.hidden||ox!==box.left||oy!==box.top)){
        slot.pin.style.transform='translate('+box.left+'px,'+box.top+'px)'
        slot.pin.style.setProperty('--tip',Math.min(box.width-10,Math.max(10,px-box.left))+'px')
        slot.pin.classList.toggle('below',box.top>py)
        slot.pin.classList.add('onMap')
      }
      setHidden(slot.pin,blocked)
    }
  }
  return {sample,place}
}
