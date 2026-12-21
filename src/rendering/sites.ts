import * as T from 'three'
import {projectPoint} from '../config/sites'
import type {Airport} from '../simulation/airport'
import {buildSeconds,blocked} from '../simulation/building'

// One batch for all safety rails. Reuse it as projects start and finish.
export function worksites(scene:T.Scene){
  const rails=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),80*8)
  const matrix=new T.Matrix4(),color=new T.Color()
  rails.visible=false
  scene.add(rails)
  let last='',count=0
  function part(x:number,y:number,z:number,w:number,h:number,d:number,c:string){
    rails.setMatrixAt(count,matrix.makeScale(w,h,d).setPosition(x,y,z))
    rails.setColorAt(count++,color.set(c))
  }
  return (s:Airport)=>{
    if(!s.construction){rails.visible=false;last='';return}
    const key=s.construction.length+'/'+Math.floor(s.elapsed/10)
    if(last===key)return
    last=key;count=0
    for(const j of s.construction){
      if(blocked(s,j.id))continue
      const site=projectPoint(j.id)!
      const land=/east|bank|land|crown-crown|logistics/.test(j.id)
      const gate=/^(build|improve)-[ABC]/.test(j.id)
      const elevation=j.id==='hall'||j.id.endsWith('-hall')?5:j.id.startsWith('upgrade-')?3.5:.3
      const x=site.x,z=site.z+(gate?1.8:0)
      const progress=1-j.left/(10*buildSeconds(j.id))
      if(land)part(x,-.6,z,5,1.35,4,'#c49c72')
      for(const dx of [-1.6,1.6]){
        part(x+dx,elevation+.35,z,.22,1.05,.22,'#f37d34')
        part(x+dx,elevation+.15,z,.48,.24,.5,'#34444a')
      }
      part(x,elevation+.58,z,3.25,.42,.17,'#fff4d7')
      part(x-1.55+progress*1.55,elevation+.58,z,Math.max(.05,3.1*progress),.27,.21,'#168372')
    }
    rails.visible=count>0;rails.count=count
    if(!count)return
    rails.instanceMatrix.needsUpdate=true;rails.instanceColor!.needsUpdate=true
    rails.computeBoundingSphere()
  }
}
