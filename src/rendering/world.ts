import {bindMapTouch} from './gestures'
import {workSite} from '../config/sites'
import type {BuildJob} from '../simulation/building'
import {ground} from '../config/airfield'
import {worksites} from './sites'
import {placeServicePlane} from './service'
import {createProfile} from './profile'
import {presets} from '../platform/preferences'
import {layoutAt,terminals,terminalId,type Selection} from '../simulation/terminals'
import {crownDistrict} from './crown'
import {soundBank} from './sound'
import {tiers} from '../simulation/tiers'
import {runways,type RunwayLevel} from '../config/runway'
import {built,clock,gateIds,stands,type Gate,type ExpansionGate} from '../simulation/infrastructure'
import {eastApron} from './eastApron'
import {portraits} from './portraits'
import {atGate,gateGrade,type Model} from '../simulation/fleet'
import {taxiRoute} from '../simulation/taxiway'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {concourse} from './concourse'
import {airfield,shore} from './island'
import {Kit,aircraft,disposeAircraft,navy,cream,orange} from './models'
import {onMovementArea,progress,type Airport,type Flight,type Phase} from '../simulation/airport'

type Point=[number,number,number]
const tracks:Partial<Record<Phase,Point[]>>={
  APPROACH:[[-46,6,5],[-39,3.3,5],[-28,.16,5]],
  LANDING:[[-28,.16,5],[16,.16,5]],
  TAXI_TO_GATE:taxiRoute('eastRunway','A1'),
  PUSHBACK:[[0,.16,-3.7],[3,.16,-3.7]],
  TAXI_TO_RUNWAY:taxiRoute('eastPush','eastRunway'),
  TAKEOFF:[[16,.16,5],[-12,.16,5],[-22,.95,5],[-34,4.1,5],[-48,9,5]]
}
const westTracks:Partial<Record<Phase,Point[]>>={
  APPROACH:[[46,6,5],[38,3.3,5],[28,.16,5]],
  LANDING:[[28,.16,5],[-22,.16,5]],
  TAXI_TO_GATE:taxiRoute('westRunway','B2'),
  PUSHBACK:[[-14,.16,-3.7],[-17,.16,-3.7]],
  TAXI_TO_RUNWAY:taxiRoute('westPush','westRunway'),
  TAKEOFF:[[-22,.16,5],[12,.16,5],[22,1,5],[34,4.1,5],[48,9,5]]
}
function splines(routes:typeof tracks){
  return new Map<string,T.Curve<T.Vector3>>(Object.entries(routes).map(([phase,points])=>[phase,new T.CatmullRomCurve3(points!.map(p=>new T.Vector3(...p)),false,'centripetal')]))
}
export function movementPaths(id:Gate,extensions:readonly ExpansionGate[]=[],level:RunwayLevel=1,sound=false){
  const base=id==='B2'?westTracks:tracks,shift=(id==='B2'?1:-1)*runways[level].extension
  const revised={...base}
  for(const phase of ['APPROACH','LANDING','TAKEOFF'] as const){
    revised[phase]=base[phase]!.map(([x,y,z],i,all):Point=>[x+shift*(phase==='LANDING'?1-i:phase==='TAKEOFF'?i/(all.length-1):1),y,z])
  }
  const home=id==='A1'||id==='B2'
  const gate=stands[id],entry=sound?'soundEntry':gate.runway
  if(sound){
    const end=level===3?151:144
    revised.APPROACH=[[end+21,6,22],[end+10,3,22],[end,.16,22]]
    revised.LANDING=[[end,.16,22],[98,.16,22]]
    revised.TAKEOFF=[[98,.16,22],[130,.16,22],[end,1,22],[end+22,9,22]]
  }
  if(!home&&!extensions.includes(id))extensions=[...extensions,id]
  const inbound=taxiRoute(entry,id,extensions),outbound=taxiRoute(gate.push,entry,extensions)
  const paths=splines({...revised,TAXI_TO_GATE:inbound,TAXI_TO_RUNWAY:outbound,PUSHBACK:[[gate.x,.16,gate.z],outbound[0]]})
  // Limit corner rounding to the painted lane, including on long straight sections.
  for(const [phase,points] of [['TAXI_TO_GATE',inbound],['TAXI_TO_RUNWAY',outbound]] as const){
    const curve=new T.CurvePath<T.Vector3>(),v=points.map(p=>new T.Vector3(...p))
    let start=v[0]
    for(let i=1;i<v.length-1;i++){
      const radius=Math.min(2.65,v[i].distanceTo(v[i-1])*(i===1?1:.45),v[i].distanceTo(v[i+1])*(i===v.length-2?1:.45))
      const before=v[i].clone().lerp(v[i-1],radius/v[i].distanceTo(v[i-1]))
      const after=v[i].clone().lerp(v[i+1],radius/v[i].distanceTo(v[i+1]))
      if(start.distanceToSquared(before)>1e-8)curve.add(new T.LineCurve3(start,before))
      curve.add(new T.QuadraticBezierCurve3(before,v[i],after));start=after
    }
    if(start.distanceToSquared(v[v.length-1])>1e-8)curve.add(new T.LineCurve3(start,v[v.length-1]))
    paths.set(phase,curve)
  }
  return paths
}
// A tug turns the nose on the stand pad. Never spin during a long trunk run.
export function groundHeading(phase:string,heading:number,p:number,tangent:T.Vector3){
  if(phase!=='PUSHBACK')return -Math.atan2(tangent.z,tangent.x)
  const t=Math.max(0,(p-.4)/.6)
  return heading-Math.PI*t*t*(3-2*t)
}
const kiosk=(r:{kind:string}|null)=>r?.kind==='kiosk'
const baggage=(r:{kind:string}|null)=>r?.kind==='baggage'
const clamp=T.MathUtils.clamp
export function createWorld(canvas:HTMLCanvasElement,onTerminal:()=>void,onBay:(index:number,harbor?:Selection)=>void,onSite:(category:'Gates'|'Land'|'Runways'|'Terminals',g?:Gate,section?:'harbor'|'crown'|'sound')=>void,initialRatio=presets.Medium.ratio,
  inspect?:{flight:(gate:Gate)=>void;depot:(key:'warehouse'|'hangar')=>void}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  const profile=new URLSearchParams(location.search).has('profile')?createProfile(renderer,canvas):undefined
  renderer.setPixelRatio(Math.min(devicePixelRatio,initialRatio))
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene();scene.background=new T.Color('#78b9bd');scene.fog=new T.FogExp2('#7ebdbe',.0024)
  // Water uses the same day/night clear colour everywhere, even beyond the clip planes.
  // Only shadows need a receiver. Keep the coast and ripples in the island batch.
  const ocean=new T.Mesh(new T.PlaneGeometry(1400,1400),new T.ShadowMaterial({color:'#143f53',opacity:.24,fog:false,depthWrite:false}))
  ocean.rotation.x=-Math.PI/2;ocean.position.y=-1.16;ocean.receiveShadow=true;scene.add(ocean)
  const hemi=new T.HemisphereLight('#fff9e9','#b9d7bf',2.05);scene.add(hemi)
  const sun=new T.DirectionalLight('#fff1d2',2.15);sun.position.set(-35,55,25);sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-47,right:47,top:43,bottom:-43,far:140});sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;sun.shadow.bias=-.0002;scene.add(sun)
  const {group,shutter,breeze,annex,verge,extendRunway,setAirportClass}=airfield();scene.add(group)
  // One unlit batch for dusk markers. No lights, blending passes or shadow casters.
  const lamps=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),180)
  lamps.visible=false;scene.add(lamps)
  let lampKey=-1
  function syncLights(s:Airport,daylight:number){
    lamps.visible=daylight<.63
    if(!lamps.visible)return
    lamps.material.color.setScalar(1.26-daylight)
    const i=s.infrastructure,key=(i.runway??1)+4*(i.sound??0)+16*Number(!!i.terminalB)+32*Number(!!i.terminalC)
    if(lampKey===key)return
    lampKey=key
    const m=new T.Matrix4(),tint=new T.Color()
    let n=0
    function lamp(x:number,y:number,z:number,w:number,h:number,d:number,c:string){
      lamps.setMatrixAt(n,m.makeScale(w,h,d).setPosition(x,y,z))
      lamps.setColorAt(n++,tint.set(c))
    }
    function strip(x:number,z:number,end:number){
      for(let a=-end;a<=end;a+=3)for(const side of [-1,1])
        if(side>0||Math.abs(x+a-(x?96:18))>3.4&&Math.abs(x+a+24)>3.4)lamp(x+a,.34,z+side*2.94,.28,.14,.23,Math.abs(a)>end-5?'#ff975a':'#fff8c6')
    }
    strip(0,5,30+runways[i.runway??1].extension)
    if(i.sound)strip(110,22,i.sound===3?45:36)
    for(let x=-10;x<3;x+=1.35)lamp(x,1.41,-9.81,1.02,.54,.07,'#ffdf96')
    if(i.terminalB)for(let x=68;x<88;x+=2)lamp(x,1,-37.64,1.64,.46,.08,'#ffe8af')
    if(i.terminalC)for(let x=126;x<157;x+=2)lamp(x,2,-36.4,1.58,.84,.08,'#ffdc86')
    lamps.count=n;lamps.instanceMatrix.needsUpdate=true;lamps.instanceColor!.needsUpdate=true
    lamps.computeBoundingSphere()
  }
  const sites=worksites(scene)
  const introduced=new WeakSet<BuildJob>()
  const hall=concourse();scene.add(hall.group)
  const crown=crownDistrict();scene.add(crown.group)
  let previewCrown=false,crownLand=false,crownLevel=0,crownPier=false
  const sound=soundBank();scene.add(sound.group)
  let previewSound=false,hasBank=false
  const district=eastApron();scene.add(district.group)
  // Keep at most one path set per runway per gate. A new layout replaces it on demand.
  const curves=new Map<number,{key:number;paths:ReturnType<typeof movementPaths>}>()
  function pathsFor(s:Airport,id:Gate,index:number,key:number,grade:RunwayLevel,useSound:boolean){
    const slot=index*2+Number(useSound),old=curves.get(slot)
    if(old?.key===key)return old.paths
    const paths=movementPaths(id,Object.keys(s.infrastructure.stands) as ExpansionGate[],grade,useSound)
    curves.set(slot,{key,paths});return paths
  }
  const aircraftViews=new Map<Gate,{plane:T.Group;model:Model;topology:number;paths:ReturnType<typeof movementPaths>}>()
  // One completion pulse is shared by all construction sites.
  const pulse=new T.Mesh(new T.RingGeometry(.92,1,32),new T.MeshBasicMaterial({color:'#ffe5a4',transparent:true,depthWrite:false}))
  pulse.rotation.x=-Math.PI/2;pulse.visible=false;scene.add(pulse)
  let pulseAge=1,initialized=false,lastHall=0,lastRunway=1
  function announceSite(x:number,z:number){
    if(!initialized)return
    pulse.position.set(x,.24,z);pulseAge=0
  }
  const addedGrades=new Map<Gate,number>()
  function syncStand(s:Airport,g:Gate){
    const level=gateGrade(s,g),last=addedGrades.get(g)??0
    if(level<=last)return
    const st=stands[g],kit=new Kit()
    announceSite(st.x,st.z);addedGrades.set(g,level)
    if(level<=1)return
    for(let n=Math.max(2,last+1);n<=level;n++){
      const side=n===2?-1:1,bridgeZ=st.z-(st.parcel==='seabrook'?.72:0)
      kit.box(n===2?orange:navy,st.x+side*5.55,.177,st.z,.44,.015,6.6)
      kit.box('#f3dc99',st.x+side*5.4,.20,st.z,.1,.04,6)
      kit.box(n===2?orange:navy,st.x+side*4.35,2.51,bridgeZ-5.4,1.18,.14,2.18)
      kit.box(navy,st.x+side*4.35,1,bridgeZ-5.1,.3,1.8,.4)
      kit.box(cream,st.x+side*4.35,2.05,bridgeZ-5.4,1.1,.8,2.1)
      kit.box(n===2?'#f5b74f':'#57b8c6',st.x+side*4.35,2.53,bridgeZ-4.48,1.22,.24,.45)
      kit.box('#559ca0',st.x+side*4.35,2.12,bridgeZ-4.32,.82,.39,.07)
    }
    scene.add(kit.finish())
  }
  let runwayEnd=31,pierOpen=false
  let ownsHarbor=false,hasHarborHall=false,harborPier=false,previewHarbor=false,ownsEast=false,previewEast=false
  // Pooled ground service vehicles (one per gate), driven by SERVICING/BOARDING phase.
  const truckBody=new T.InstancedMesh(new T.BoxGeometry(1.05,.52,.65),new T.MeshStandardMaterial({color:'#efbc57',roughness:.8}),gateIds.length*2)
  const truckCab=new T.InstancedMesh(new T.BoxGeometry(.45,.42,.58),new T.MeshStandardMaterial({color:cream,roughness:.7}),gateIds.length)
  truckBody.castShadow=true;truckCab.castShadow=true;truckBody.frustumCulled=false;truckCab.frustumCulled=false
  const pallets=new T.InstancedMesh(new T.BoxGeometry(1,.86,.9),new T.MeshStandardMaterial({color:'#ce8a42'}),2)
  pallets.frustumCulled=false
  // Low quality and remote stands lie outside the starter shadow map.
  const shade=new T.InstancedMesh(new T.CircleGeometry(1,16).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:'#183840',transparent:true,opacity:.23,depthWrite:false}),gateIds.length)
  shade.frustumCulled=false
  scene.add(truckBody,truckCab,pallets,shade)
  const crowd=new T.Group(), count=16, maxPeople=2*(count+12)
  const coat=new T.InstancedMesh(new T.BoxGeometry(.29,.52,.25),new T.MeshStandardMaterial(),maxPeople)
  const head=new T.InstancedMesh(new T.SphereGeometry(.157,7,5),new T.MeshStandardMaterial(),maxPeople)
  const legs=new T.InstancedMesh(new T.BoxGeometry(.23,.3,.2),new T.MeshStandardMaterial({color:navy}),maxPeople)
  for(let i=0;i<maxPeople;i++){
    coat.setColorAt(i,new T.Color([orange,cream,navy,'#e1bd52'][i%4]))
    head.setColorAt(i,new T.Color(['#ae7654','#e6b892','#875c47'][i%3]))
  }
  const people=[coat,head,legs]
  for(const mesh of people){mesh.frustumCulled=false;mesh.castShadow=true;crowd.add(mesh)}
  scene.add(crowd)
  const camera=new T.OrthographicCamera(-45,45,30,-30,.1,500)
  const controls=new OrbitControls(camera,canvas)
  controls.enableDamping=true;controls.dampingFactor=.14;controls.enableRotate=false;controls.screenSpacePanning=false
  controls.mouseButtons.LEFT=T.MOUSE.PAN
  controls.minZoom=.65;controls.maxZoom=3
  const aim=new T.Vector3(),eye=new T.Vector3()
  let focusing=false,focusZoom=1,reducedMotion=false
  let overview=true,portrait=false
  controls.addEventListener('start',()=>{focusing=false;overview=false})
  function focus(x:number,z:number,dx:number,dy:number,dz:number,zoom:number){
    overview=false;aim.set(x,0,z);eye.set(x+dx,dy,z+dz);focusZoom=zoom;focusing=true
  }
  function fitHome(){
    // Project the built shoreline, runway and open concourse onto the camera's right axis.
    // The long runway runs up the phone. An unbuilt district has no influence on scale.
    const rightX=12/Math.hypot(68,12),rightZ=-68/Math.hypot(68,12)
    let low=Infinity,high=-Infinity
    function include(x:number,z:number){
      const u=rightX*x+rightZ*z
      low=Math.min(low,u);high=Math.max(high,u)
    }
    for(const [x,z] of shore)include(x*1.065,z*1.065)
    include(-runwayEnd,8);include(runwayEnd,2)
    include(pierOpen?13:1,-31.5)
    controls.target.z=(high+low)/(2*rightZ)
    return 77*.94/(high-low)
  }
  function reset(){
    overview=true;focusing=false
    previewCrown=false;previewSound=false;previewHarbor=false;previewEast=false
    controls.target.set(crownLand?76:hasBank?57:ownsHarbor?31:ownsEast?14:0,0,-6)
    // Turn the long coast towards the long edge of a phone. Keep both thresholds in reach.
    if(!portrait)camera.position.set(30,52,74)
    else if(crownLand||hasBank)camera.position.set(63,70,51)
    else camera.position.set(68,98,12)
    controls.minZoom=crownLand?.27:hasBank?.32:.52
    camera.zoom=portrait?(crownLand?.37:hasBank?.41:ownsHarbor?.68:ownsEast?.9:fitHome()):
      crownLand?.29:hasBank?.35:ownsHarbor?.52:ownsEast?.71:1
    camera.position.add(controls.target)
    camera.updateProjectionMatrix();controls.update()
  }
  let resized=true,positionCard=false
  let viewWidth=0,viewHeight=0
  const cardPoint=new T.Vector3()
  let hasCard=false
  // Offset just the projection while a purchase is open. Closing restores the player's pose.
  function frameSite(point?:{x:number,z:number}){
    if(!point&&!hasCard)return
    hasCard=!!point
    if(point)cardPoint.set(point.x,0,point.z)
    resized=positionCard=true
  }
  function resize() {
    resized=positionCard=true
    if(!canvas.clientWidth||!canvas.clientHeight)return
    viewWidth=canvas.clientWidth;viewHeight=canvas.clientHeight
    const a=viewWidth/viewHeight,wasPortrait=portrait
    portrait=a<.7
    const width=Math.max(77,a*42)
    const shift=portrait?(crownLand||hasBank?14:2.8):width*clamp((.85-a)*.14,0,.055)
    Object.assign(camera,{left:-width/2,right:width/2,top:width/a/2+shift,bottom:-width/a/2+shift})
    if(overview&&portrait!==wasPortrait)reset()
    camera.updateProjectionMatrix();renderer.setSize(viewWidth,viewHeight,false)
  }
  reset();resize();window.addEventListener('resize',resize)
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{
    if(canvas.clientWidth!==viewWidth||canvas.clientHeight!==viewHeight)resize()
  }).observe(canvas)
  const up=new T.Vector3(0,1,0), offset=new T.Vector3(), correction=new T.Vector3()
  function rotate(dir:number){overview=false;focusing=false;offset.copy(camera.position).sub(controls.target).applyAxisAngle(up,dir*Math.PI/8);camera.position.copy(controls.target).add(offset);controls.update()}
  function zoom(factor:number){overview=false;focusing=false;camera.zoom=clamp(camera.zoom*factor,controls.minZoom,controls.maxZoom);camera.updateProjectionMatrix()}
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||canvas.closest('[inert]')||document.querySelector('dialog[open]')||(e.target instanceof HTMLElement&&e.target.matches('input,select,textarea')))return
    const key=e.key.toLowerCase()
    if(key==='q'||key==='e')rotate(key==='q'?-1:1)
    const movement:Record<string,[number,number]>={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]}
    if(movement[key]){
      focusing=false
      e.preventDefault();const [x,z]=movement[key]
      offset.set(x,0,z).applyAxisAngle(up,controls.getAzimuthalAngle()).multiplyScalar(1.4/camera.zoom)
      camera.position.add(offset);controls.target.add(offset)
    }
  })
  function focusConcourse(harbor:Selection=false){
    focus(terminals[terminalId(harbor)].offset,harbor?-29:-24,13,65,-48,2.4)
  }
  const floorPlane=new T.Plane(new T.Vector3(0,1,0),-.32),hit=new T.Vector3()
  // One frame for every selectable footprint. Only repainted when the hit changes.
  const frame=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:'#fff2a1',depthTest:false,transparent:true,opacity:.94,depthWrite:false}),8)
  frame.renderOrder=5;frame.visible=false;frame.frustumCulled=false;scene.add(frame)
  const outline=new T.Matrix4(),pointer=new T.Vector2(),ray=new T.Raycaster()
  const terminalBounds=new T.Box3(new T.Vector3(-11,0,-15.2),new T.Vector3(3.2,4,-8.6))
  const crownBounds=new T.Box3(new T.Vector3(124,0,-42.5),new T.Vector3(158,5.4,-36))
  const harborBounds=new T.Box3(new T.Vector3(66,0,-42.4),new T.Vector3(88,4,-37.5))
  const depots=[
    {key:'warehouse',label:'Cargo warehouse',x:182},
    {key:'hangar',label:'Maintenance hangar',x:169}
  ] as const
  const depotBounds=new T.Box3(),projected=new T.Vector3()
  let warehouse=false,hangar=false,tracked:Gate|undefined
  let hover='',selected=false
  function highlight(label='',x=0,z=0,w=0,d=0){
    if(hover===label)return
    tracked=undefined;frame.position.set(0,0,0)
    hover=label;frame.visible=!!label;resized=true
    canvas.title=label;canvas.style.cursor=label?'pointer':''
    if(!label)return
    let n=0
    for(const side of [-1,1])for(const end of [-1,1]){
      const a=x+side*w/2,b=z+end*d/2,arm=Math.min(2,w*.25)
      frame.setMatrixAt(n++,outline.makeScale(arm,.08,.23).setPosition(a-side*arm/2,.4,b))
      frame.setMatrixAt(n++,outline.makeScale(.23,.08,1.45).setPosition(a,.4,b-end*.725))
    }
    frame.instanceMatrix.needsUpdate=true
  }
  function pick(e:PointerEvent,open:boolean){
    const r=canvas.getBoundingClientRect()
    pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
    ray.setFromCamera(pointer,camera)
    if(!ray.ray.intersectPlane(floorPlane,hit))return highlight()
    // Project at most twelve airframes only on input. Nearest center wins at overview zoom.
    if(inspect){
      let best:Gate|undefined,distance=Infinity
      const scale=r.width*camera.zoom/(camera.right-camera.left)
      const radius=Math.max(e.pointerType==='touch'?22:9,scale*2.5)
      for(const [id,{plane}] of aircraftViews){
        if(!plane.visible)continue
        projected.copy(plane.position);projected.y+=1;projected.project(camera)
        const d=Math.hypot((projected.x-pointer.x)*r.width/2,(projected.y-pointer.y)*r.height/2)
        if(d<=radius&&d<distance){distance=d;best=id}
      }
      if(best){
        highlight('Flight · '+best,0,0,8.4,7.4)
        tracked=best;frame.position.copy(aircraftViews.get(best)!.plane.position)
        if(open)inspect.flight(best)
        return
      }
      for(const depot of depots){
        if(!(depot.key==='warehouse'?warehouse:hangar))continue
        depotBounds.min.set(depot.x-6,0,-37)
        depotBounds.max.set(depot.x+6,5.9,-25)
        if(ray.ray.intersectsBox(depotBounds)){
          highlight(depot.label,depot.x,-31,12,12)
          if(open)inspect.depot(depot.key)
          return
        }
      }
    }
    const {x,z}=hit
    const shift=x>=69?ground.concourseShift:0
    if(z>=-31.5+shift&&z<=-18.5+shift){
      const hall=x>=131&&crownLevel?'C':x>=69&&hasHarborHall?'B':'A'
      const left=terminals[hall].offset-11,extended=hall==='C'?crownPier:hall==='B'?harborPier:pierOpen
      if(x>=left&&x<left+(extended?24:12)){
        const col=Math.floor((x-left)/6),row=Number(z>-25+shift),bay=2*col+row
        highlight('Terminal '+hall+' · Bay '+(bay+1),left+3+6*col,-28.25+shift+6.5*row,5.8,6)
        if(open)onBay(bay,hall==='C'?'C':hall==='B')
        return
      }
    }
    if(ray.ray.intersectsBox(terminalBounds)){
      highlight('Terminal A',annex.visible?-1.8:-4,-12.2,annex.visible?18.4:14,6.4)
      if(open)onTerminal()
      return
    }
    if(crownLevel&&ray.ray.intersectsBox(crownBounds)){
      highlight('Terminal C',141,-39.4,34,6)
      if(open)onSite('Terminals',undefined,'crown')
      return
    }
    if(hasHarborHall&&ray.ray.intersectsBox(harborBounds)){
      highlight('Terminal B',harborBounds.max.x===92?79:77,-40,harborBounds.max.x-66,5)
      if(open)onSite('Terminals',undefined,'harbor')
      return
    }
    for(const id of gateIds){
      const g=stands[id]
      if(Math.abs(x-g.x)>=4.7||Math.abs(z-g.z)>=3.5)continue
      if(g.parcel==='east'&&!ownsEast&&!previewEast||g.parcel==='harbor'&&!ownsHarbor&&!previewHarbor||
        (g.parcel==='crown'||g.parcel==='logistics')&&!crownLand&&!previewCrown)continue
      highlight('Gate '+id,g.x,g.z,9.4,7)
      if(open)onSite('Gates',id)
      return
    }
    if((hasBank||previewSound||hasHarborHall)&&Math.abs(z-22)<7&&Math.abs(x-110)<51){
      highlight('Sound Bank · 09R / 27L',110,22,90,6)
      if(open)onSite('Runways',undefined,'sound')
    }else if(Math.abs(z-5)<2.7&&Math.abs(x)<runwayEnd){
      highlight('Runway 09 / 27',0,5,2*runwayEnd,5.6)
      if(open)onSite('Runways')
    }else if(x>=96&&x<192&&z>=-41&&z<=2&&(hasBank||previewCrown)){
      highlight('Crown district',144,-19.5,96,43)
      if(open)onSite('Land',undefined,'crown')
    }else if(x>30&&x<(ownsHarbor||previewHarbor?96:64)&&z>=-24&&z<2){
      highlight(x<64?'East apron':'Harbor land',x<64?47:80,-11,32,26)
      if(open)onSite('Land',undefined,x<64?undefined:'harbor')
    }else highlight()
  }
  function select(e:PointerEvent){
    pick(e,true)
    selected=!!hover&&!!document.querySelector('dialog[open]')
  }
  bindMapTouch(canvas,camera,controls,select,()=>{
    focusing=false;overview=false;highlight()
  })
  let startX=0,startY=0,tap=-1
  canvas.addEventListener('pointerdown',e=>{
    tap=e.isPrimary&&e.button===0?e.pointerId:-1
    startX=e.clientX;startY=e.clientY
    highlight()
  })
  canvas.addEventListener('pointermove',e=>{
    if(e.buttons||e.pointerType==='touch'){
      if(Math.hypot(e.clientX-startX,e.clientY-startY)>6)tap=-1
    }else pick(e,false)
  })
  canvas.addEventListener('pointercancel',()=>{tap=-1;highlight()})
  canvas.addEventListener('pointerleave',()=>{if(!selected)highlight()})
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerId===tap&&Math.hypot(e.clientX-startX,e.clientY-startY)<=6){
      select(e)
    }
    tap=-1
  })
  window.addEventListener('close',()=>{if(selected){selected=false;highlight()}},true)
  controls.addEventListener('start',()=>highlight())
  const pos=new T.Vector3(),tangent=new T.Vector3(),matrix=new T.Matrix4(),truckMat=new T.Matrix4()
  const frustum=new T.Frustum(),clip=new T.Matrix4(),area=new T.Sphere()
  function inView(x:number,z:number,radius:number){
    area.center.set(x,1,z);area.radius=radius
    return frustum.intersectsSphere(area)
  }
  const lastView=new T.Matrix4()
  let lastDraw=performance.now(),lastDayPhase=-1,lastShadow=-Infinity
  let lastRevision=-1,lastTick=-1,animationLeft=0,wasMoving=false
  let previousCap=0,previousReduced=false,wasPaused=false
  function draw(s:Airport,alpha:number,opts?:{ratio?:number;reducedMotion?:boolean;maxPeople?:number;showVehicles?:boolean;shadows?:boolean;shadowHz?:number;dayPhase?:number;revision?:number;paused?:boolean}){
    const now=performance.now(),dt=Math.min(.1,(now-lastDraw)/1000);lastDraw=now
    const reduced=opts?.reducedMotion??false
    reducedMotion=reduced;controls.enableDamping=!reduced
    const revision=opts?.revision??0
    const changed=revision!==lastRevision||lastTick!==s.elapsed
    const qualityChanged=(opts?.maxPeople??maxPeople)!==previousCap||previousReduced!==reduced||
      (opts?.shadows??true)!==renderer.shadowMap.enabled
    const lightingChanged=opts?.dayPhase!==undefined&&opts.dayPhase!==lastDayPhase
    if(opts?.ratio){
      const ratio=Math.min(devicePixelRatio,opts.ratio)
      if(renderer.getPixelRatio()!==ratio){renderer.setPixelRatio(ratio);resized=true}
    }
    if(opts?.shadows!==undefined)renderer.shadowMap.enabled=opts.shadows
    if(opts?.dayPhase!==undefined&&(lightingChanged||revision!==lastRevision)){
      lastDayPhase=opts.dayPhase
      // Subtle visual-only day/night cycle (0=noon, 0.25=dusk, 0.5=night)
      const angle=opts.dayPhase*Math.PI*2,daylight=Math.max(.22,.5+.5*Math.cos(angle))
      const warm=Math.max(0,Math.sin(angle))
      syncLights(s,daylight)
      sun.intensity=.55+1.65*daylight;hemi.intensity=.65+1.45*daylight
      sun.color.setRGB(1, .88-.18*warm, .75-.32*warm)
      const bgR=(120*daylight+24*(1-daylight))/255,bgG=(185*daylight+44*(1-daylight))/255,bgB=(189*daylight+78*(1-daylight))/255
      ;(scene.background as T.Color).setRGB(bgR,bgG,bgB,T.SRGBColorSpace)
      if(scene.fog instanceof T.FogExp2)scene.fog.color.setRGB(bgR,bgG,bgB,T.SRGBColorSpace)
    }
    if(!initialized){
      ownsEast=s.infrastructure.east;ownsHarbor=!!s.infrastructure.harbor
      crownLand=!!s.infrastructure.crown;hasBank=!!s.infrastructure.bank
      runwayEnd=31+runways[s.infrastructure.runway??1].extension;pierOpen=s.pier
      reset();resize()
      // Include the incoming Sparrow from the opening frame, before it reaches the strip.
      if(!portrait&&!ownsEast&&!s.flights&&s.phase==='APPROACH'){
        camera.zoom=.8;camera.updateProjectionMatrix()
      }
    }
    // Follow new remote orders once. Panning, reset and restored saves retain control.
    if(s.construction)for(const job of s.construction){
      if(introduced.has(job))continue
      introduced.add(job)
      if(!initialized)continue
      const site=workSite(s,job.id)
      if(site.kind==='room'||job.id==='hall')continue
      if(job.id==='build-east')previewEast=true
      if(job.id==='harbor-land')previewHarbor=true
      if(job.id==='sound-bank')previewSound=true
      if(job.id==='crown-crown')previewCrown=true
      if(site.kind==='land'||site.kind==='structure'||!inView(site.x,site.z,2)){
        focus(site.x,site.z,20,62,58,site.kind==='land'?.94:1.5)
      }
    }
    controls.minZoom=crownLand||previewCrown?.27:hasBank||previewSound?.32:.52
    if(focusing){
      const end=reducedMotion||camera.position.distanceToSquared(eye)<.001
      const blend=end?1:1-Math.exp(-10*dt)
      controls.target.lerp(aim,blend);camera.position.lerp(eye,blend)
      camera.zoom+=(focusZoom-camera.zoom)*blend;camera.updateProjectionMatrix();focusing=!end
    }
    controls.update()
    correction.set(clamp(controls.target.x,-runwayEnd,crownLand||previewCrown?192:hasBank||previewSound?162:ownsHarbor||previewHarbor?95:(ownsEast||previewEast)?60:26)-controls.target.x,-controls.target.y,clamp(controls.target.z,previewCrown||crownLand||previewHarbor||ownsHarbor?-45:-32,hasBank||previewSound?33:15)-controls.target.z)
    controls.target.add(correction);camera.position.add(correction)
    camera.updateMatrixWorld()
    if(positionCard){
      positionCard=false
      camera.clearViewOffset()
      if(hasCard){
        projected.copy(cardPoint).project(camera)
        const sheet=viewWidth<=viewHeight&&viewWidth<=1024
        const dx=sheet?0:Math.min(viewWidth*.51,540)/2
        const dy=sheet?viewHeight*.30:0
        camera.setViewOffset(viewWidth,viewHeight,viewWidth*projected.x/2+dx,dy-viewHeight*projected.y/2,viewWidth,viewHeight)
      }
    }
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const paused=!!opts?.paused
    if(paused&&wasPaused&&!resized&&!lightingChanged&&!changed&&!qualityChanged&&pulseAge>=1&&animationLeft===0&&
      !wasMoving&&clip.equals(lastView))return false
    const viewChanged=!!s.construction&&!clip.equals(lastView)
    wasPaused=paused;resized=false;lastView.copy(clip)
    frustum.setFromProjectionMatrix(clip)
    const levelChanged=lastRunway!==(s.infrastructure.runway??1)
    let dirty=lastRevision!==revision||levelChanged
    // Use the same capped delta as the building animation after a background pause.
    animationLeft=dirty&&initialized ? .5 : Math.max(0,animationLeft-dt)
    lastRevision=revision;lastTick=s.elapsed
    previousCap=opts?.maxPeople??maxPeople;previousReduced=reduced
    breeze(reduced?0:(s.elapsed+alpha)/10)
    setAirportClass(s.tier??1,tiers[(s.tier??1)-1].name)
    if(annex.visible!==(s.level===2))announceSite(5.2,-10)
    terminalBounds.max.x=s.level===2?7.4:3.2
    harborBounds.max.x=s.infrastructure.terminalB?.level===2?92:88
    annex.visible=s.level===2;pierOpen=s.pier;hall.sync(s,dt,reduced)
    const level=s.infrastructure.runway??1
    if(level!==lastRunway){announceSite(-30-runways[level].extension,5);lastRunway=level}
    const hallLevel=s.infrastructure.terminalB?.level??0
    if(hallLevel!==lastHall){announceSite(77,-40);lastHall=hallLevel}
    if(!ownsHarbor&&s.infrastructure.harbor)announceSite(77,-10)
    sites(s,alpha,opts?.maxPeople,reduced,inView,viewChanged)
    extendRunway(runways[level].extension);runwayEnd=31+runways[level].extension
    crownLand=!!s.infrastructure.crown;crownPier=!!s.infrastructure.terminalC?.pier
    const nextLevel=s.infrastructure.terminalC?.level??0
    if(crownLevel!==nextLevel){announceSite(141,-39);crownLevel=nextLevel}
    warehouse=!!s.cargo?.warehouse;hangar=!!s.cargo?.hangar
    crown.sync(s,dt,reduced,previewCrown)
    hasBank=!!s.infrastructure.bank
    if(sound.sync(s.infrastructure,previewSound)){dirty=true;announceSite(110,22)}
    let plots=0
    for(let n=2;n<gateIds.length;n++)if(built(s,gateIds[n]))plots|=1<<n
    const peopleCap=opts?.maxPeople??maxPeople
    let visible=0,shades=0,trucks=0,loads=0,movingPlane=false
    shutter.visible=true;shutter.scale.y=1;shutter.position.y=0
    function drawFlight(f:Flight,index:number){
      const id=gateIds[index],stand=stands[id],tail=atGate(s,id)
      const useSound=f.strip==='sound',grade=useSound?s.infrastructure.sound!:level
      const topology=(grade+(useSound?4:0))*4096+plots
      let view=aircraftViews.get(id)
      if(!tail){
        if(view){dirty=true;scene.remove(view.plane);disposeAircraft(view.plane);aircraftViews.delete(id)}
        return
      }
      if(!view||view.model!==tail.model){
        dirty=true
        if(view){scene.remove(view.plane);disposeAircraft(view.plane)}
        view={plane:aircraft([orange,'#278cc6','#239c91','#c95874'][index%4],tail.model),model:tail.model,topology,paths:pathsFor(s,id,index,topology,grade,useSound)}
        aircraftViews.set(id,view);scene.add(view.plane)
      }
      if(Math.floor(view.topology/4096)!==Math.floor(topology/4096)||(index>=2&&view.topology!==topology&&!onMovementArea(f))){
        view.paths=pathsFor(s,id,index,topology,grade,useSound)
        view.topology=topology
      }
      const {plane}=view,path=view.paths.get(f.phase)
      const tow=tail.visit?.stage==='in'||tail.visit?.stage==='out'
      if(plane.visible!==(tow||f.phase!=='DEPARTED'))dirty=true
      plane.visible=tow||f.phase!=='DEPARTED'
      if(tow){
        movingPlane=!paused
        const lift=placeServicePlane(plane,tail.visit!,id,level,alpha)
        shutter.visible=lift<1;shutter.position.y=lift*3.9;shutter.scale.y=1-lift
        return
      }
      if(!plane.visible)return
      const serving=f.phase==='BOARDING'||f.phase==='DISEMBARKING'
      const p=path||serving?progress(s,alpha,f):0
      const parkedHeading=stand.heading
      if(path){
        movingPlane=!paused
        const t=f.phase==='LANDING'?1-(1-p)**1.6:f.phase==='TAKEOFF'?p**1.5:p
        path.getPointAt(t,pos);path.getTangentAt(t,tangent);plane.position.copy(pos)
        plane.rotation.order='YXZ'
        plane.rotation.y=groundHeading(f.phase,parkedHeading,p,tangent)
        plane.rotation.z=f.phase==='APPROACH'||f.phase==='TAKEOFF'?Math.asin(tangent.y)*.7*(f.phase==='APPROACH'?clamp((1-p)*6,0,1):1):0
      }else{plane.position.set(stand.x,.16,stand.z);plane.rotation.set(0,parkedHeading,0)}
      const {x,y,z}=plane.position
      if(y<1.5&&(x>46||!renderer.shadowMap.enabled)&&inView(x,z,5)){
        matrix.makeRotationY(plane.rotation.y).scale(offset.set(3.35,1,1.21)).setPosition(x+.35,.236,z-.25)
        shade.setMatrixAt(shades++,matrix)
      }
      const nearStand=inView(stand.x,stand.z,10)
      if(opts?.showVehicles!==false&&(serving||f.phase==='SERVICING')&&nearStand){
        const st=stand
        const approach=reduced?1:f.phase==='DISEMBARKING'?p:f.phase==='SERVICING'?1:1-p
        const tx=st.x+(index>1?4.9:5.05),tz=st.z-(index>1?4:2.8)+approach*2.4
        truckBody.setMatrixAt(2*trucks,truckMat.makeTranslation(tx,.36,tz))
        truckCab.setMatrixAt(trucks,truckMat.makeTranslation(tx,.44,tz+.55))
        // Tow a low baggage trailer in the same instance batch.
        truckBody.setMatrixAt(2*trucks+1,truckMat.makeScale(.85,.7,1).setPosition(tx,.32,tz-.9))
        trucks++
      }
      if(tail.model==='titan'){
        if(nearStand&&f.phase==='BOARDING'&&opts?.showVehicles!==false){
          const t=reduced?.5:(p*5)%1
          pallets.setMatrixAt(loads++,truckMat.makeTranslation(stand.x+3.3-t*2,.8+t,stand.z-4+t*4))
        }
        return
      }
      if(!serving)return
      // One waiting figure represents two passengers. The active service bay
      // and its remaining manifest determine where the visible line forms.
      const bay=layoutAt(s,id).rooms.findIndex(f.phase==='BOARDING'?kiosk:baggage)
      const queueEnd=bay<0?-9:-8+6*Math.floor(bay/2)
      const waiting=inView(terminals[stand.terminal].offset+queueEnd,index>1?-29:-24,6)?Math.ceil(12*(1-p)):0
      for(let i=0;i<waiting&&visible<peopleCap;i++){
        const x=terminals[stand.terminal].offset+queueEnd+(i%6)*.44,z=-25+(stand.terminal==='A'?0:ground.concourseShift)+(i<6?-.38:.38)+index*.3
        legs.setMatrixAt(visible,matrix.makeTranslation(x,.5,z))
        coat.setMatrixAt(visible,matrix.makeTranslation(x,.86,z))
        head.setMatrixAt(visible,matrix.makeTranslation(x,1.24,z));visible++
      }
      if(!nearStand)return
      for(let i=0;i<count&&visible<peopleCap;i++){
        const journey=p*2.15-i/(count-1)*1.15
        if(journey<0||journey>1)continue
        const t=f.phase==='BOARDING'?1-journey:journey
        const x=index>1?stand.x-1.27-3.41*t:index?-11.7+.4*t:-2.35-1.65*t
        const z=(index>1?stand.z-2.57-.9*t:-4.95-3.35*t)+(i%2)*.17
        const bob=reduced?0:Math.abs(Math.sin(t*34+i))*.065
        legs.setMatrixAt(visible,matrix.makeTranslation(x,.31+bob,z));coat.setMatrixAt(visible,matrix.makeTranslation(x,.67+bob,z));head.setMatrixAt(visible,matrix.makeTranslation(x,1.05+bob,z));visible++
      }
    }
    ownsEast=s.infrastructure.east;verge.visible=!ownsEast;ownsHarbor=!!s.infrastructure.harbor;hasHarborHall=!!s.infrastructure.terminalB;harborPier=!!s.infrastructure.terminalB?.pier;district.sync(s,dt,reduced)
    for(let index=0;index<gateIds.length;index++){
      const id=gateIds[index]
      if(!built(s,id))continue
      const f=clock(s,id)
      syncStand(s,id);drawFlight(f,index)
    }
    if(tracked){
      const plane=aircraftViews.get(tracked)?.plane
      if(plane?.visible)frame.position.copy(plane.position)
      else highlight()
    }
    initialized=true;pulseAge=Math.min(1,pulseAge+dt)
    pulse.visible=!reduced&&pulseAge<1
    if(pulse.visible){pulse.scale.setScalar(2+6*pulseAge);pulse.material.opacity=.75*(1-pulseAge)}
    // Reuse the construction ring while the first plane is the guide target.
    const first=aircraftViews.get('A1')?.plane
    if(pulseAge>=1&&!s.onboarding.done&&s.onboarding.step<2&&first?.visible&&!frame.visible){
      pulse.visible=true
      pulse.position.copy(first.position);pulse.position.y+=.1
      pulse.scale.setScalar(4.6+(reduced?0:.23*Math.sin((s.elapsed+alpha)*.34)))
      pulse.material.opacity=.96
    }
    shade.count=shades;shade.visible=shades>0
    if(shades)shade.instanceMatrix.needsUpdate=true
    pallets.count=loads;pallets.visible=loads>0;if(loads)pallets.instanceMatrix.needsUpdate=true
    truckBody.count=2*trucks;truckCab.count=trucks
    truckBody.visible=trucks>0;truckCab.visible=trucks>0
    if(trucks>0){truckBody.instanceMatrix.needsUpdate=true;truckCab.instanceMatrix.needsUpdate=true}
    crowd.visible=visible>0
    if(visible)for(const mesh of people){mesh.count=visible;mesh.instanceMatrix.needsUpdate=true}
    // Fixed sun direction. Repaint moving casters at 20/30 Hz and once at rest.
    const moving=movingPlane||(!paused&&(visible>0||trucks>0))||animationLeft>0
    const refresh=renderer.shadowMap.enabled&&(dirty||qualityChanged||moving!==wasMoving||
      moving&&now-lastShadow>=1000/(opts?.shadowHz??20)-.5)
    if(refresh){renderer.shadowMap.needsUpdate=true;lastShadow=now}
    wasMoving=moving
    profile?.begin()
    renderer.render(scene,camera)
    profile?.end(refresh)
    return true
  }
  return {profile,draw,zoom,rotate,reset,focusConcourse,frameSite,
    planePoint(gate:Gate){
      const plane=aircraftViews.get(gate)?.plane
      if(!plane?.visible)return
      projected.copy(plane.position);projected.y+=1
      return projected.project(camera)
    },
    project(x:number,z:number){return projected.set(x,0,z).project(camera)},
    focusCrown(){previewCrown=true;focus(145,-18,22,58,72,.7)},
    focusSound(){previewSound=true;focus(110,22,15,60,72,.68)},
    focusHarbor(){previewHarbor=true;focus(77,-17,30,52,74,1.4)},
    focusGate(g:Gate){const st=stands[g];if(st.parcel==='east')previewEast=true;focus(st.x,st.z,24,44,58,1.55)},
    focusEast(){previewEast=true;focus(46,-10,30,52,74,1.5)},portrait:portraits(renderer)}
}
