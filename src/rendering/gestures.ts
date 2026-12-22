import type {OrthographicCamera,Vector3} from 'three'

type Point={x:number;y:number}
type View={target:Vector3;minZoom:number;maxZoom:number}
type Bounds={left:number;top:number;width:number;height:number}

// Match the point on the apron under the old centroid to the new centroid.
// Turning about world Y keeps the current height and tilt, including after a focus.
export function moveView(camera:OrthographicCamera,view:View,rect:Bounds,
  x:number,y:number,nextX:number,nextY:number,scale:number,turn:number){
  const {target}=view,{left,right,top,bottom,position}=camera
  const dx=position.x-target.x,dz=position.z-target.z,h=position.y-target.y
  const radius=Math.hypot(dx,dz)
  if(!rect.width||!rect.height||!radius||!h)return
  const tilt=Math.hypot(radius,h)/h
  const w=(right-left)/rect.width,d=(top-bottom)/rect.height
  const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2
  const oldX=(x-cx)*w/camera.zoom+(right+left)/2
  const oldZ=((y-cy)*d/camera.zoom-(top+bottom)/2)*tilt
  const zoom=Math.min(view.maxZoom,Math.max(view.minZoom,camera.zoom*scale))
  const newX=(nextX-cx)*w/zoom+(right+left)/2
  const newZ=((nextY-cy)*d/zoom-(top+bottom)/2)*tilt
  const c=Math.cos(turn),s=Math.sin(turn),rx=dx*c+dz*s,rz=dz*c-dx*s
  target.x+=(oldX*dz+oldZ*dx-newX*rz-newZ*rx)/radius
  target.z+=(oldZ*dz-oldX*dx-newZ*rz+newX*rx)/radius
  position.set(target.x+rx,position.y,target.z+rz)
  if(zoom!==camera.zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
}

// Own touch exclusively on the canvas. OrbitControls retains mouse and wheel.
export function bindMapTouch(canvas:HTMLCanvasElement,camera:OrthographicCamera,view:View,
  select:(event:PointerEvent)=>void,begin:()=>void){
  const fingers=new Map<number,Point>()
  let bounds:Bounds,tap=-1
  function down(e:PointerEvent){
    if(e.pointerType!=='touch')return
    e.stopImmediatePropagation()
    if(!fingers.size){
      bounds=canvas.getBoundingClientRect()
      begin()
    }
    tap=!fingers.size&&e.isPrimary?e.pointerId:-1
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    canvas.setPointerCapture(e.pointerId)
  }
  function move(e:PointerEvent){
    if(e.pointerType!=='touch')return
    e.stopImmediatePropagation()
    const a=fingers.get(e.pointerId)
    if(!a)return
    const x=e.clientX,y=e.clientY
    if(tap===e.pointerId&&Math.hypot(x-a.x,y-a.y)<=6)return
    tap=-1
    if(fingers.size===1)moveView(camera,view,bounds,a.x,a.y,x,y,1,0)
    if(fingers.size===2){
      for(const b of fingers.values()){
        if(b===a)continue
        const u=a.x-b.x,v=a.y-b.y,r=x-b.x,t=y-b.y
        const old=Math.hypot(u,v),next=Math.hypot(r,t)
        // A collapsed pair has no useful direction. Rebase when fingers separate.
        if(Math.min(old,next)>=12)moveView(camera,view,bounds,
          (a.x+b.x)/2,(a.y+b.y)/2,(x+b.x)/2,(y+b.y)/2,
          next/old,Math.atan2(u*t-v*r,u*r+v*t))
      }
    }
    a.x=x;a.y=y
  }
  function finish(e:PointerEvent){
    if(e.pointerType!=='touch')return
    e.stopImmediatePropagation()
    const a=fingers.get(e.pointerId)
    if(!a)return
    const pick=e.type==='pointerup'&&e.pointerId===tap&&Math.hypot(e.clientX-a.x,e.clientY-a.y)<=6
    fingers.delete(e.pointerId);tap=-1
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)
    if(pick)select(e)
  }
  canvas.addEventListener('pointerdown',down,true)
  canvas.addEventListener('pointermove',move,true)
  canvas.addEventListener('pointerup',finish,true)
  canvas.addEventListener('pointercancel',finish,true)
  canvas.addEventListener('lostpointercapture',finish,true)
  window.addEventListener('pointerdown',e=>{if(!e.isPrimary)tap=-1},true)
  window.addEventListener('blur',()=>{
    tap=-1
    for(const id of fingers.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
    fingers.clear()
  })
}
