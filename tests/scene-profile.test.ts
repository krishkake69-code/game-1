import {expect,it,vi} from 'vitest'
import * as T from 'three'
import {soundBank} from '../src/rendering/sound'
import {createWorld} from '../src/rendering/world'
import {Resolution} from '../src/rendering/resolution'
import {presets} from '../src/platform/preferences'
import {initial,tick} from '../src/simulation/airport'
import {hub} from './hub'
import {maximum} from './maximum'

// Run the real visual update and Three matrix pass. No rasterization or GPU timing.
let scene:T.Scene,camera:T.Camera,ratio=1,passes=0,draws=0
vi.mock('three',async original=>({...await original<typeof T>(),WebGLRenderer:class{
  shadowMap={enabled:true,autoUpdate:true,needsUpdate:false}
  setSize(){}
  setPixelRatio(n:number){ratio=n}
  getPixelRatio(){return ratio}
  render(s:T.Scene,c:T.Camera){
    draws++;scene=s;camera=c;s.updateMatrixWorld();c.updateMatrixWorld()
    if(this.shadowMap.enabled&&(this.shadowMap.autoUpdate||this.shadowMap.needsUpdate))passes++
    this.shadowMap.needsUpdate=false
  }
}}))
vi.mock('three/addons/controls/OrbitControls.js',()=>({OrbitControls:class{
  target=new T.Vector3();mouseButtons={};touches={}
  constructor(private cam:T.Camera){}
  addEventListener(){}
  update(){this.cam.lookAt(this.target)}
}}))
it('profiles starter, developed and maximum overview scenes at 1920x1080 DPR 2',()=>{
  const noop=()=>{},measure=performance.now.bind(performance)
  let now=0
  vi.spyOn(performance,'now').mockImplementation(()=>now)
  vi.stubGlobal('window',{addEventListener:noop})
  vi.stubGlobal('location',{search:''})
  vi.stubGlobal('devicePixelRatio',2)
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillText:noop,clearRect:noop})})})
  const canvas={clientWidth:1920,clientHeight:1080,addEventListener:noop} as unknown as HTMLCanvasElement
  try{
    for(const setup of [initial,hub,maximum])for(const quality of ['Low','Medium','High'] as const){
      const s=setup(),world=createWorld(canvas,noop,noop,noop),opts=presets[quality]
      world.draw(s,0,opts);world.reset()
      let sim=0,draw=0
      for(let n=-60;n<600;n++){
        if(n===0)passes=0
        now+=1000/60
        if(n%6===0){const t=measure();tick(s);if(n>=0)sim+=measure()-t}
        const t=measure();world.draw(s,((n+60)%6)/6,opts);if(n>=0)draw+=measure()-t
      }
      const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      const geo=new Set(),mat=new Set()
      let batches=0,triangles=0
      scene.traverseVisible(o=>{
        if(!(o instanceof T.Mesh)||o.frustumCulled&&!frustum.intersectsObject(o))return
        batches++;geo.add(o.geometry);mat.add(o.material)
        triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o instanceof T.InstancedMesh?o.count:1)
      })
      console.log(setup.name,quality,ratio,batches,triangles,geo.size,mat.size,passes,(draw/600).toFixed(4),(sim/100).toFixed(4))
      expect(batches).toBeGreaterThan(0)
      expect(batches).toBeLessThan(140)
      expect(geo.size).toBeLessThan(60)
      expect(mat.size).toBeLessThan(40)
      expect(ratio).toBe(opts.ratio)
      if(opts.shadows){
        expect(passes).toBeGreaterThan(0)
        expect(passes).toBeLessThanOrEqual(quality==='High'?310:210)
      }else expect(passes).toBe(0)
      const paused={...opts,paused:true}
      world.draw(s,0,paused)
      const resting=draws
      for(let i=0;i<10;i++){now+=17;world.draw(s,0,paused)}
      expect(draws).toBe(resting)
      world.rotate(1);world.draw(s,0,paused)
      expect(draws).toBe(resting+1)
      world.draw(s,0,{...paused,revision:1})
      expect(draws).toBe(resting+2)
      world.draw(s,0,opts)
      expect(draws).toBe(resting+3)
      // The same world must respond to live changes without advancing the clock.
      for(const mode of [presets.Low,presets.High,presets.Medium]){
        const before=passes
        world.draw(s,0,{...mode,paused:true})
        expect(ratio).toBe(mode.ratio)
        expect(passes-before).toBe(mode.shadows?1:0)
      }
    }
  }finally{vi.restoreAllMocks();vi.unstubAllGlobals()}
})

it('keeps Sound Bank empty until bought and builds each funded stage just once',()=>{
  const bank=soundBank(),i=initial().infrastructure
  const outline=bank.group.children.length
  for(let frame=0;frame<300;frame++)bank.sync(i,frame%2===0)
  expect(bank.group.children).toHaveLength(outline)
  i.bank=true
  expect(bank.sync(i,false)).toBe(true)
  const funded=bank.group.children.length
  expect(funded).toBeGreaterThan(outline)
  expect(bank.sync(i,false)).toBe(false)
  expect(bank.group.children).toHaveLength(funded)
})

it('only adjusts Auto after sustained load or recovery and holds the manual caps',()=>{
  const r=new Resolution()
  function run(count:number,fps:number){
    let ratio=0
    while(count--)ratio=r.sample('Auto',2,1/fps,false)
    return ratio
  }
  expect(run(30,20)).toBe(1.25)
  expect(run(10,20)).toBe(1.125)
  expect(run(200,25)).toBe(.75)
  expect(run(200,60)).toBe(.75)
  expect(run(200,60)).toBe(.875)
  expect(run(200,45)).toBe(.875)
  expect(run(1400,60)).toBe(1.25)
  for(const q of ['Low','Medium','High'] as const){
    for(let i=0;i<200;i++)expect(r.sample(q,2,.08,false)).toBe(presets[q].ratio)
  }
  expect(run(30,20)).toBe(1.25)
  r.sample('Auto',2,.05,true)
  expect(run(20,20)).toBe(1.25)
  expect(r.sample('Auto',1,.016,false)).toBe(1)
})

import {createProfile} from '../src/rendering/profile'
it('reports local frame and CPU samples without inventing unsupported GPU times',()=>{
  const gl={getExtension:()=>null,getParameter:()=>'test backend',getContextAttributes:()=>({antialias:true})}
  const renderer={shadowMap:{enabled:false},getContext:()=>gl,getPixelRatio:()=>1,info:{memory:{geometries:40},render:{calls:42,triangles:4000}}}
  const canvas={width:900,height:600,clientWidth:900,clientHeight:600,dataset:{}}
  const profile=createProfile(renderer as unknown as T.WebGLRenderer,canvas as HTMLCanvasElement)
  const info=vi.spyOn(console,'info').mockImplementation(()=>{})
  vi.stubGlobal('devicePixelRatio',2)
  try{
    for(let n=0;n<201;n++){
      profile.frame(1+n*100,'Low',false)
      profile.tick(1);profile.hud(2);profile.begin();profile.end(false);profile.render(3)
    }
    expect(info).toHaveBeenCalledTimes(2)
    for(const [,json] of info.mock.calls){
      expect(JSON.parse(json)).toMatchObject({fps:10,frames:100,tickMs:1,hudMs:2,drawCpuMs:3,gpuMs:null,calls:42})
    }
    expect(canvas.dataset).toMatchObject({drawCalls:'42',triangles:'4000',geometries:'40'})
  }finally{info.mockRestore();vi.unstubAllGlobals()}
})

it('reuses a bounded marker batch through repeated day and night changes',()=>{
  const noop=()=>{}
  vi.stubGlobal('window',{addEventListener:noop})
  vi.stubGlobal('location',{search:''})
  vi.stubGlobal('devicePixelRatio',1)
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillText:noop,clearRect:noop})})})
  try{
    const canvas={clientWidth:390,clientHeight:844,addEventListener:noop} as unknown as HTMLCanvasElement
    const world=createWorld(canvas,noop,noop,noop),s=maximum(),save=JSON.stringify(s)
    world.draw(s,0,{dayPhase:.5})
    const size=scene.children.length
    const markers=scene.children.find(o=>o instanceof T.InstancedMesh&&o.material instanceof T.MeshBasicMaterial) as T.InstancedMesh
    expect(markers.count).toBeGreaterThan(100)
    expect(markers.count).toBeLessThanOrEqual(markers.instanceMatrix.count)
    for(let n=0;n<40;n++){
      world.draw(s,0,{dayPhase:n%2*.5,reducedMotion:true})
      expect(markers.visible).toBe(Boolean(n%2))
      expect(scene.children.length).toBe(size)
    }
    expect(JSON.stringify(s)).toBe(save)
  }finally{vi.unstubAllGlobals()}
})

it('frames a restored hub on phones and never inspects a stand after pinch or drag',()=>{
  const noop=()=>{},inspect=vi.fn(),listeners=new Map<string,(e:Partial<PointerEvent>)=>void>()
  vi.stubGlobal('window',{addEventListener:noop})
  vi.stubGlobal('location',{search:''})
  vi.stubGlobal('devicePixelRatio',1)
  vi.stubGlobal('document',{querySelector:()=>null,createElement:()=>({getContext:()=>({fillText:noop,clearRect:noop})})})
  try{
    const canvas={clientWidth:390,clientHeight:844,style:{},
      getBoundingClientRect:()=>({left:0,top:0,width:390,height:844}),
      addEventListener:(name:string,fn:(e:Partial<PointerEvent>)=>void)=>listeners.set(name,fn)} as unknown as HTMLCanvasElement
    const s=maximum(),world=createWorld(canvas,noop,noop,inspect)
    world.draw(s,0,{paused:true})
    for(const [x,z] of [[-44,5],[192,-40],[110,22]]){
      const p=new T.Vector3(x,0,z).project(camera)
      expect(Math.abs(p.x)).toBeLessThan(1)
      expect(p.y).toBeGreaterThan(-.6)
      expect(p.y).toBeLessThan(.2)
    }
    const zoom=(camera as T.OrthographicCamera).zoom
    world.zoom(1.2)
    expect((camera as T.OrthographicCamera).zoom).toBeCloseTo(zoom*1.2)
    world.reset();world.draw(s,0,{paused:true})
    const p=new T.Vector3(140,.32,-15).project(camera)
    const touch={clientX:(1+p.x)*195,clientY:(1-p.y)*422,pointerId:1,isPrimary:true,button:0,pointerType:'touch'}
    const fire=(name:string,extra:Partial<PointerEvent>={})=>listeners.get('pointer'+name)!({...touch,...extra})
    fire('down');fire('down',{pointerId:2,isPrimary:false});fire('up',{pointerId:2});fire('up')
    fire('down');fire('move',{clientX:0});fire('up')
    fire('down');fire('cancel');fire('up')
    expect(inspect).not.toHaveBeenCalled()
    fire('move',{pointerType:'mouse'})
    expect(canvas.title).toBe('Gate C2')
    fire('down');fire('up')
    expect(inspect).toHaveBeenCalledExactlyOnceWith('Gates','C2')
  }finally{vi.unstubAllGlobals()}
})

it('restores the exact day and night capture airports without a fallback',async()=>{
  const {decode}=await import('../src/simulation/airport')
  for(const [setup,count] of [[initial,1],[hub,6],[maximum,12]] as const){
    const s=setup()
    for(const time of [1200,3000]){
      while(s.elapsed<time)tick(s)
      const restored=decode(JSON.parse(JSON.stringify(s)))
      expect(restored?.fleet).toHaveLength(count)
      expect(restored?.elapsed).toBe(time)
      expect(restored?.cash).toBe(s.cash)
    }
  }
})

it('picks moving aircraft and each built depot without triggering purchases',()=>{
  const noop=()=>{},flight=vi.fn(),depot=vi.fn(),site=vi.fn()
  const handlers=new Map<string,(e:Partial<PointerEvent>)=>void>()
  vi.stubGlobal('window',{addEventListener:noop})
  vi.stubGlobal('location',{search:''})
  vi.stubGlobal('devicePixelRatio',1)
  vi.stubGlobal('document',{querySelector:()=>null,createElement:()=>({getContext:()=>({fillText:noop,clearRect:noop})})})
  try{
    const canvas={clientWidth:1440,clientHeight:900,style:{},
      getBoundingClientRect:()=>({left:0,top:0,width:1440,height:900}),
      addEventListener:(name:string,fn:(e:Partial<PointerEvent>)=>void)=>handlers.set(name,fn)} as unknown as HTMLCanvasElement
    function tap(x:number,y:number,z:number){
      const p=new T.Vector3(x,y,z).project(camera)
      const event={pointerId:1,isPrimary:true,button:0,clientX:720*(1+p.x),clientY:450*(1-p.y)}
      handlers.get('pointerdown')!(event);handlers.get('pointerup')!(event)
    }
    const starter=initial(),small=createWorld(canvas,noop,noop,site,1,{flight,depot})
    for(let i=0;i<90;i++)tick(starter)
    small.draw(starter,0)
    const plane=scene.children.find(o=>o instanceof T.Group&&o.visible&&o.position.z===5)!
    tap(plane.position.x,plane.position.y+1,5)
    expect(flight).toHaveBeenCalledExactlyOnceWith('A1')
    const s=maximum(),large=createWorld(canvas,noop,noop,site,1,{flight,depot}),save=JSON.stringify(s)
    large.draw(s,0)
    tap(169,3,-31);tap(182,3,-31)
    expect(depot.mock.calls).toEqual([['hangar'],['warehouse']])
    expect(site).not.toHaveBeenCalled()
    expect(JSON.stringify(s)).toBe(save)
  }finally{vi.unstubAllGlobals()}
})

it('fills more of a tall phone, reframes a selected gate and restores the view on rotation',()=>{
  let resize=()=>{}
  const noop=()=>{}
  vi.stubGlobal('window',{addEventListener:(type:string,fn:()=>void)=>{if(type==='resize')resize=fn}})
  vi.stubGlobal('location',{search:''})
  vi.stubGlobal('devicePixelRatio',2)
  vi.stubGlobal('document',{querySelector:()=>null,createElement:()=>({getContext:()=>({fillText:noop,clearRect:noop})})})
  try{
    const canvas={clientWidth:390,clientHeight:844,style:{},addEventListener:noop}
    const world=createWorld(canvas as unknown as HTMLCanvasElement,noop,noop,noop)
    const s=initial()
    world.draw(s,0,{paused:true})
    const pad=world.project(1,-31.5).x,coast=world.project(-16*1.065,14*1.065).x
    expect((pad-coast)/2).toBeGreaterThanOrEqual(.8)
    expect((pad-coast)/2).toBeLessThanOrEqual(.95)
    expect(Math.max(Math.abs(pad),Math.abs(coast))).toBeLessThan(1)
    for(let i=0;i<220;i++)tick(s)
    world.draw(s,0,{paused:true})
    const plane=world.planePoint('A1')!
    expect(Math.hypot((1+plane.x)*195-171,(1-plane.y)*422-441)).toBeLessThan(2)
    const near=world.project(-31,5).clone(),far=world.project(31,5).clone()
    expect(Math.abs(near.y-far.y)).toBeGreaterThan(.72)
    for(const p of [near,far,new T.Vector3(-46,7,5).project(camera)]){
      expect(Math.abs(p.x)).toBeLessThan(1)
      expect(Math.abs(p.y)).toBeLessThan(.75)
    }
    const gate={x:-14,z:-3.7}
    const before=world.project(gate.x,gate.z).clone()
    world.frameSite(gate);world.draw(s,0,{paused:true})
    expect(world.project(gate.x,gate.z).y).toBeCloseTo(.60)
    world.frameSite();world.draw(s,0,{paused:true})
    expect(world.project(gate.x,gate.z).distanceTo(before)).toBeLessThan(1e-6)
    canvas.clientWidth=844;canvas.clientHeight=390;resize()
    world.frameSite(gate);world.draw(s,0,{paused:true})
    expect(world.project(gate.x,gate.z).x).toBeLessThan(-.45)
    world.frameSite();world.draw(s,0,{paused:true})
    expect(Math.abs(world.project(-31,5).x-world.project(31,5).x)).toBeGreaterThan(1)
  }finally{vi.unstubAllGlobals()}
})

it('retains a manually twisted camera and zoom through embedded orientation changes',()=>{
  const noop=()=>{}
  let resize=noop
  const touch=new Map<string,(e:Partial<PointerEvent>)=>void>()
  vi.stubGlobal('window',{addEventListener:(name:string,f:()=>void)=>{if(name==='resize')resize=f}})
  vi.stubGlobal('location',{search:''})
  vi.stubGlobal('devicePixelRatio',2)
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillText:noop,clearRect:noop})})})
  try{
    const canvas={clientWidth:844,clientHeight:390,style:{},
      addEventListener:(name:string,f:(e:Partial<PointerEvent>)=>void,capture:boolean)=>{if(capture)touch.set(name,f)},
      getBoundingClientRect:()=>({top:0,left:0,width:844,height:390}),
      setPointerCapture:noop,hasPointerCapture:()=>true,releasePointerCapture:noop}
    const world=createWorld(canvas as unknown as HTMLCanvasElement,noop,noop,noop)
    const s=initial(),draw=()=>world.draw(s,0,{paused:true})
    draw()
    const start=camera.getWorldDirection(new T.Vector3()),zoom=(camera as T.OrthographicCamera).zoom
    const send=(name:string,id:number,x:number,y:number)=>touch.get('pointer'+name)!({
      pointerId:id,pointerType:'touch',isPrimary:id===1,clientX:x,clientY:y,stopImmediatePropagation:noop})
    send('down',1,342,195);send('down',2,502,195)
    send('move',1,422,95);send('move',2,422,295)
    send('up',2,422,295);send('up',1,422,95);draw()
    const twisted=camera.getWorldDirection(new T.Vector3())
    expect(twisted.y).toBeCloseTo(start.y)
    expect(twisted.x).toBeCloseTo(start.z)
    expect(twisted.z).toBeCloseTo(-start.x)
    const pose=camera.position.clone()
    for(const [w,h] of [[390,844],[667,375],[844,390]]){
      canvas.clientWidth=w;canvas.clientHeight=h;resize();draw()
      expect(camera.getWorldDirection(new T.Vector3()).distanceTo(twisted)).toBeLessThan(1e-6)
      expect(camera.position.distanceTo(pose)).toBeLessThan(1e-6)
      expect((camera as T.OrthographicCamera).zoom).toBeCloseTo(zoom*1.25)
    }
  }finally{vi.unstubAllGlobals()}
})
