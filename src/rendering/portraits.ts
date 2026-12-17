import * as T from 'three'
import {aircraft,disposeAircraft} from './models'
import type {Model} from '../simulation/fleet'

const liveries:Record<Model,string>={
  sparrow:'#fa7543',falcon:'#278cc6',skyline:'#239c91',horizon:'#c95874',atlas:'#d26d43',titan:'#fa7543'
}

// Photograph the same procedural airframe used on the apron once per class.
export function portraits(renderer:T.WebGLRenderer){
  const cache=new Map<Model,string>()
  return (model:Model)=>{
    const saved=cache.get(model);if(saved)return saved
    const w=288,h=140,stage=new T.Scene(),cam=new T.OrthographicCamera(-6,6,2.92,-2.92,.1,60)
    cam.position.set(7,7.2,14);cam.lookAt(0,1,0)
    const item=aircraft(liveries[model],model);stage.add(item,new T.HemisphereLight('#fff5df','#79a9a5',2.3))
    const sun=new T.DirectionalLight('#fff4d5',2);sun.position.set(3,8,5);stage.add(sun)
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    stage.background=new T.Color('#d9e8dd')
    const previous=renderer.getRenderTarget(),pixels=new Uint8Array(w*h*4)
    try{
      renderer.setRenderTarget(target);renderer.render(stage,cam);renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
    }finally{renderer.setRenderTarget(previous);target.dispose();disposeAircraft(item)}
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d')!,im=ctx.createImageData(w,h)
    for(let y=0;y<h;y++)im.data.set(pixels.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4)
    ctx.putImageData(im,0,0);const result=canvas.toDataURL();cache.set(model,result);return result
  }
}
