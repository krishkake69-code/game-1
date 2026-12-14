import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {airfield} from './island'
import {aircraft,navy,cream,orange} from './models'
import {progress,type Airport,type Phase} from '../simulation/airport'

type Point=[number,number,number]
const tracks:Partial<Record<Phase,Point[]>>={
  APPROACH:[[-46,6,5],[-39,3.3,5],[-28,.16,5]],
  LANDING:[[-28,.16,5],[16,.16,5]],
  TAXI_TO_GATE:[[16,.16,5],[17,.16,4.5],[17.1,.16,3.5],[16,.16,2],[16,.16,-2.3],[15.5,.16,-3.3],[14.5,.16,-3.7],[0,.16,-3.7]],
  PUSHBACK:[[0,.16,-3.7],[3,.16,-3.7]],
  TAXI_TO_RUNWAY:[[3,.16,-3.7],[14.6,.16,-3.7],[15.7,.16,-3],[16,.16,-2],[16,.16,3.3],[15.6,.16,4.6],[14.6,.16,5]],
  TAKEOFF:[[14.6,.16,5],[-12,.16,5],[-22,.95,5],[-34,4.1,5],[-48,9,5]]
}
const paths=new Map(Object.entries(tracks).map(([phase,points])=>[phase,new T.CatmullRomCurve3(points!.map(p=>new T.Vector3(...p)),false,'centripetal')]))
const clamp=T.MathUtils.clamp
export function createWorld(canvas:HTMLCanvasElement,onTerminal:()=>void) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene();scene.background=new T.Color('#78b9bd')
  const ocean=new T.Mesh(new T.PlaneGeometry(1400,1400),new T.MeshStandardMaterial({color:'#76babd',roughness:1}))
  ocean.rotation.x=-Math.PI/2;ocean.position.y=-1.16;ocean.receiveShadow=true;scene.add(ocean)
  scene.add(new T.HemisphereLight('#fff9e9','#c4dbc4',2.0))
  const sun=new T.DirectionalLight('#fff1d2',2.05);sun.position.set(-35,55,25);sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-47,right:47,top:43,bottom:-43,far:140});sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;sun.shadow.bias=-.0002;scene.add(sun)
  const {group,annex}=airfield();scene.add(group)
  const plane=aircraft();scene.add(plane)
  const crowd=new T.Group(), count=16
  const coat=new T.InstancedMesh(new T.BoxGeometry(.29,.52,.25),new T.MeshStandardMaterial(),count)
  const head=new T.InstancedMesh(new T.SphereGeometry(.157,7,5),new T.MeshStandardMaterial(),count)
  const legs=new T.InstancedMesh(new T.BoxGeometry(.23,.3,.2),new T.MeshStandardMaterial({color:navy}),count)
  for(let i=0;i<count;i++){
    coat.setColorAt(i,new T.Color([orange,cream,navy,'#e1bd52'][i%4]))
    head.setColorAt(i,new T.Color(['#ae7654','#e6b892','#875c47'][i%3]))
  }
  for(const mesh of [coat,head,legs]){mesh.frustumCulled=false;mesh.castShadow=true;crowd.add(mesh)}
  scene.add(crowd)
  const camera=new T.OrthographicCamera(-45,45,30,-30,.1,500)
  const controls=new OrbitControls(camera,canvas)
  controls.enableDamping=true;controls.dampingFactor=.14;controls.enableRotate=false;controls.screenSpacePanning=false
  controls.mouseButtons.LEFT=T.MOUSE.PAN;controls.touches.ONE=T.TOUCH.PAN;controls.touches.TWO=T.TOUCH.DOLLY_PAN
  controls.minZoom=.65;controls.maxZoom=3
  function reset(){
    controls.target.set(0,0,-2);camera.position.copy(controls.target).add(new T.Vector3(30,52,74))
    camera.zoom=1;camera.updateProjectionMatrix();controls.update()
  }
  function resize() {
    const a=canvas.clientWidth/canvas.clientHeight
    const width=Math.max(77,a*42)
    Object.assign(camera,{left:-width/2,right:width/2,top:width/a/2,bottom:-width/a/2})
    camera.updateProjectionMatrix();renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
  }
  reset();resize();window.addEventListener('resize',resize)
  const up=new T.Vector3(0,1,0), offset=new T.Vector3(), correction=new T.Vector3()
  function rotate(dir:number){offset.copy(camera.position).sub(controls.target).applyAxisAngle(up,dir*Math.PI/8);camera.position.copy(controls.target).add(offset);controls.update()}
  function zoom(factor:number){camera.zoom=clamp(camera.zoom*factor,.65,3);camera.updateProjectionMatrix()}
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    const key=e.key.toLowerCase()
    if(key==='q'||key==='e')rotate(key==='q'?-1:1)
    const movement:Record<string,[number,number]>={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]}
    if(movement[key]){
      e.preventDefault();const [x,z]=movement[key]
      offset.set(x,0,z).applyAxisAngle(up,controls.getAzimuthalAngle()).multiplyScalar(1.4/camera.zoom)
      camera.position.add(offset);controls.target.add(offset)
    }
  })
  let startX=0,startY=0
  canvas.addEventListener('pointerdown',e=>{startX=e.clientX;startY=e.clientY})
  const ray=new T.Raycaster(), terminalBounds=new T.Box3(new T.Vector3(-11,0,-13),new T.Vector3(3.2,3.4,-6.4))
  canvas.addEventListener('pointerup',e=>{
    if(Math.hypot(e.clientX-startX,e.clientY-startY)>6)return
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera)
    if(ray.ray.intersectsBox(terminalBounds))onTerminal()
  })
  const pos=new T.Vector3(),tangent=new T.Vector3(),matrix=new T.Matrix4()
  function draw(s:Airport,alpha:number){
    const p=progress(s,alpha),path=paths.get(s.phase)
    plane.visible=s.phase!=='DEPARTED'
    if(path){
      const t=s.phase==='LANDING'?1-(1-p)**1.6:s.phase==='TAKEOFF'?p**1.5:p
      path.getPointAt(t,pos);path.getTangentAt(t,tangent);plane.position.copy(pos)
      plane.rotation.order='YXZ'
      plane.rotation.y=s.phase==='PUSHBACK'?Math.PI:s.phase==='TAXI_TO_RUNWAY'&&p<.21?Math.PI*(1-p/.21):-Math.atan2(tangent.z,tangent.x)
      plane.rotation.z=s.phase==='APPROACH'||s.phase==='TAKEOFF'?Math.asin(tangent.y)*.7:0
    }else{plane.position.set(0,.16,-3.7);plane.rotation.set(0,Math.PI,0)}
    annex.visible=s.level===2
    crowd.visible=s.phase==='BOARDING'||s.phase==='DISEMBARKING'
    if(crowd.visible){
      let visible=0
      for(let i=0;i<count;i++){
        const journey=p*2.15-i/(count-1)*1.15
        if(journey<0||journey>1)continue
        const t=s.phase==='BOARDING'?1-journey:journey
        const x=1.8-7*t,z=-4.25-2.95*t+.35*Math.sin(t*Math.PI)+(i%2)*.17
        const bob=Math.abs(Math.sin(t*34+i))*.065
        legs.setMatrixAt(visible,matrix.makeTranslation(x,.31+bob,z));coat.setMatrixAt(visible,matrix.makeTranslation(x,.67+bob,z));head.setMatrixAt(visible,matrix.makeTranslation(x,1.05+bob,z))
        visible++
      }
      for(const mesh of [legs,coat,head]){mesh.count=visible;mesh.instanceMatrix.needsUpdate=true}
    }
    controls.update()
    correction.set(clamp(controls.target.x,-26,26)-controls.target.x,-controls.target.y,clamp(controls.target.z,-15,15)-controls.target.z)
    controls.target.add(correction);camera.position.add(correction)
    renderer.render(scene,camera)
  }
  return {draw,zoom,rotate,reset}
}
