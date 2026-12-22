import {afterEach,expect,it,vi} from 'vitest'
import {OrthographicCamera,Vector3} from 'three'
import {bindMapTouch} from '../src/rendering/gestures'
import {compactMap,pinSize,showPin} from '../src/ui/suggestion'
import {worldActions,type Action} from '../src/ui/worldActions'
import {initial,tick} from '../src/simulation/airport'
import {beginBuild} from '../src/simulation/building'

afterEach(()=>vi.unstubAllGlobals())

function map(){
  const canvas=new EventTarget(),host=new EventTarget(),ids=new Set<number>()
  vi.stubGlobal('window',host)
  const rect={left:40,top:60,width:800,height:360}
  Object.assign(canvas,{
    getBoundingClientRect:()=>rect,
    setPointerCapture:(id:number)=>ids.add(id),releasePointerCapture:(id:number)=>ids.delete(id),
    hasPointerCapture:(id:number)=>ids.has(id)
  })
  const camera=new OrthographicCamera(-40,40,21,-15,.1,500)
  const view={target:new Vector3(11,0,-6),minZoom:.52,maxZoom:3}
  camera.position.set(30,52,74).add(view.target)
  const point=new Vector3(14,0,-9)
  function screen(){
    camera.lookAt(view.target);camera.updateMatrixWorld()
    const p=point.clone().project(camera)
    return {x:40+(1+p.x)*400,y:60+(1-p.y)*180}
  }
  const select=vi.fn()
  bindMapTouch(canvas as HTMLCanvasElement,camera,view,select,vi.fn())
  const send=(name:string,id:number,x:number,y:number)=>{
    const event=Object.assign(new Event(name),{pointerType:'touch',pointerId:id,isPrimary:id===1,clientX:x,clientY:y})
    canvas.dispatchEvent(event)
  }
  return {camera,view,screen,send,select,ids,host}
}
it('twists and pinches about a translated centroid in a shifted embedded viewport',()=>{
  const {camera,view,screen,send}=map()
  const {x,y}=screen(),offset=()=>camera.position.clone().sub(view.target)
  const before=offset()
  send('pointerdown',1,x-60,y);send('pointerdown',2,x+60,y)
  send('pointermove',1,x+15,y-100);send('pointermove',2,x+15,y+140)
  expect(camera.zoom).toBeCloseTo(2)
  expect(offset().distanceTo(new Vector3(before.z,before.y,-before.x))).toBeLessThan(.00001)
  expect(screen().x).toBeCloseTo(x+15)
  expect(screen().y).toBeCloseTo(y+20)
  send('pointermove',2,x+15,y+310)
  expect(camera.zoom).toBe(3)
  send('pointermove',2,x+15,y-80)
  expect(camera.zoom).toBe(view.minZoom)
})
it('pans one-to-one, rebases a remaining finger and never picks at the end of a drag',()=>{
  const {send,screen,select,ids}=map(),before=screen()
  send('pointerdown',1,100,100);send('pointermove',1,160,110)
  expect(screen().x).toBeCloseTo(before.x+60)
  expect(screen().y).toBeCloseTo(before.y+10)
  send('pointerdown',2,200,200);expect(ids.size).toBe(2)
  send('pointerup',2,200,200);send('pointermove',1,100,100);send('pointerup',1,100,100)
  expect(screen().x).toBeCloseTo(before.x)
  expect(ids.size).toBe(0)
  expect(select).not.toHaveBeenCalled()
  send('pointerdown',1,100,100);send('pointermove',1,103,101);send('pointerup',1,102,103)
  expect(select).toHaveBeenCalledOnce()
})
it('recovers after cancel, lost capture, interrupted taps and coincident contacts',()=>{
  const {send,select,ids,host,camera}=map()
  for(const type of ['pointercancel','lostpointercapture','blur']){
    send('pointerdown',1,111,110);send('pointerdown',2,111,110)
    send('pointermove',1,112,110)
    if(type==='blur')host.dispatchEvent(new Event('blur'))
    else send(type,2,111,110)
    send('pointerup',1,111,110);send('pointerup',2,111,110)
    expect(ids.size).toBe(0)
  }
  send('pointerdown',1,111,110)
  host.dispatchEvent(Object.assign(new Event('pointerdown'),{isPrimary:false}))
  send('pointerup',1,111,110)
  expect(select).not.toHaveBeenCalled()
  expect(camera.zoom).toBe(1)
  send('pointerdown',1,111,110);send('pointerup',1,111,110)
  expect(select).toHaveBeenCalledOnce()
})
it('keeps only the first desktop suggestion expanded and preserves paid work and service on phones',()=>{
  const s=initial()
  for(let i=0;i<220;i++)tick(s)
  s.fleet[0].condition=42
  expect(beginBuild(s,'hall',3500)).toBe(true)
  const actions=worldActions(s)
  expect(actions.map(a=>a.key).slice(0,2)).toEqual(['repair','building-hall'])
  expect(actions.map((a,i)=>pinSize(a,i===0,false)).filter(p=>p.expanded)).toHaveLength(1)
  for(const [w,h] of [[844,390],[800,360],[932,430],[740,360],[667,375],[390,844],[320,568]]){
    expect(compactMap(w,h)).toBe(true)
    expect(pinSize(actions[0],true,true)).toMatchObject({width:48,height:48,expanded:false})
    expect(pinSize(actions[1],false,true)).toMatchObject({width:78,height:48,timer:'20s'})
    expect(actions.slice(0,2).every(a=>showPin(a,0,true,true))).toBe(true)
  }
  const optional:Action={key:'runway',label:'Upgrade runway',cost:14000,icon:'landing',x:16,z:5}
  expect(showPin(optional,13999,true,false)).toBe(false)
  expect(showPin(optional,14000,true,false)).toBe(true)
  expect(showPin(optional,14000,true,true)).toBe(false)
})
