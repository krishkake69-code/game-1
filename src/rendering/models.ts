import * as T from 'three'

// Batch identical primitives, including per-instance paint, after assembly.
export class Kit {
  private parts = new Map<T.BufferGeometry,{matrix:T.Matrix4,color:T.Color}[]>()
  private boxGeo = new T.BoxGeometry()
  private round = new Map<string,T.CylinderGeometry>()
  private sphere = new T.SphereGeometry(.5,16,10)
  private dummy = new T.Object3D()
  put(g:T.BufferGeometry,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0) {
    this.dummy.position.set(x,y,z); this.dummy.scale.set(w,h,d); this.dummy.rotation.set(rx,ry,rz)
    this.dummy.updateMatrix()
    if(!this.parts.has(g)) this.parts.set(g,[])
    this.parts.get(g)!.push({matrix:this.dummy.matrix.clone(),color:new T.Color(c)})
  }
  box(c:string,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rz=0) {
    this.put(this.boxGeo,c,x,y,z,w,h,d,0,ry,rz)
  }
  oval(c:string,x:number,y:number,z:number,w:number,h:number,d:number) {
    this.put(this.sphere,c,x,y,z,w,h,d)
  }
  cyl(c:string,x:number,y:number,z:number,r:number,h:number,n=12,top=1) {
    const key=n+'/'+top
    if(!this.round.has(key)) this.round.set(key,new T.CylinderGeometry(top,1,1,n))
    this.put(this.round.get(key)!,c,x,y,z,r,h,r)
  }
  finish() {
    const group=new T.Group(), mat=new T.MeshStandardMaterial({roughness:.88,flatShading:true})
    for(const [geo,parts] of this.parts) {
      const mesh=new T.InstancedMesh(geo,mat,parts.length)
      parts.forEach((p,i)=>{mesh.setMatrixAt(i,p.matrix);mesh.setColorAt(i,p.color)})
      mesh.castShadow=true; mesh.receiveShadow=true;group.add(mesh)
    }
    return group
  }
}
export const navy='#164951', glass='#4f959f', cream='#fff4dc', orange='#fa7543'
export function aircraft(livery=orange) {
  const k=new Kit()
  k.oval(cream,0,1,0,7.1,1.04,1.05)
  k.oval(navy,2.35,1.3,0,1.6,.52,.94)
  for(const sign of [-1,1]){
    k.box(cream,-.35,.95,sign*1.9,1.48,.16,3.4,-sign*.19)
    k.box(livery,-.66,.97,sign*3.47,1.18,.18,.43,-sign*.19)
    k.oval(navy,.28,.79,sign*1.55,1.9,.56,.56)
    k.box(livery,-2.82,1.14,sign*.75,.79,.14,1.45,-sign*.24)
    for(let i=0;i<7;i++) k.oval(navy,-1.5+i*.47,1.16,sign*.49,.24,.24,.08)
    k.oval('#303c3c',-.5,.24,sign*.49,.44,.46,.18)
  }
  k.box(livery,-2.75,1.66,0,.84,1.65,.18,0,.34)
  k.box(cream,-2.85,1.89,0,.86,.2,.2,0,.34)
  k.oval(navy,2,.23,0,.36,.43,.2)
  return k.finish()
}
