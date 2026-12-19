import type {Airport} from '../simulation/airport'
import {setHidden,setText} from './dom'
import {recommendation} from './guidance'
import {jumpLabel,projectPoint} from './projects'

type Projector=(x:number,z:number)=>{x:number,y:number}
export function setupSuggestion(s:Airport,jump:(id:string)=>void,project:Projector){
  const pin=document.getElementById('suggest')!,action=document.getElementById('suggestAction')!
  const key='seabrook.hideSuggestion'
  let dismissed=false,id='',point:ReturnType<typeof projectPoint>,lastX=-1,lastY=-1
  try{dismissed=localStorage.getItem(key)==='yes'}catch{/* storage optional */}
  document.getElementById('dismissTip')!.onclick=()=>{
    dismissed=true;pin.hidden=true
    try{localStorage.setItem(key,'yes')}catch{/* keep the session choice */}
  }
  document.getElementById('guideReplay')!.addEventListener('click',()=>{
    dismissed=false
    try{localStorage.removeItem(key)}catch{/* storage optional */}
  })
  // A moving finger or second pointer must never activate the recommendation.
  let pointer=-1,x=0,y=0
  action.onpointerdown=e=>{pointer=e.isPrimary?e.pointerId:-1;x=e.clientX;y=e.clientY}
  action.onpointermove=e=>{if(e.pointerId===pointer&&Math.hypot(x-e.clientX,y-e.clientY)>6)pointer=-1}
  action.onpointercancel=()=>{pointer=-1}
  window.addEventListener('pointerdown',e=>{if(!e.isPrimary)pointer=-1},true)
  action.onclick=e=>{
    if(id&&(!e.detail||pointer>=0&&Math.hypot(x-e.clientX,y-e.clientY)<=6))jump(id)
    pointer=-1
  }
  function refresh(){
    const ob=s.onboarding
    const next=dismissed||!ob.done||ob.pending.length||(!s.flights&&ob.skipped)?'':recommendation(s)
    setHidden(pin,!next)
    if(next===id)return
    id=next;point=projectPoint(id);lastX=lastY=-1
    if(id)setText(action,jumpLabel(s,id))
  }
  function place(){
    if(pin.hidden)return
    const p=point&&project(point.x,point.z)
    const px=p?Math.round((p.x+1)*innerWidth/2):0
    const py=p?Math.round((1-p.y)*innerHeight/2)-60:0
    if(px===lastX&&py===lastY)return
    lastX=px;lastY=py
    const anchored=!!p&&px>=118&&px<=innerWidth-118&&py>=92&&py<innerHeight-158&&
      (py>innerHeight/2+6||py+52<innerHeight/2)
    pin.classList.toggle('onMap',anchored)
    pin.style.transform=anchored?'translate(calc('+px+'px - 50%),'+py+'px)':''
  }
  return {refresh,place}
}
