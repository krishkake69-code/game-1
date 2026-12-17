import type {WebGLRenderer} from 'three'
import type {Quality} from '../platform/preferences'

// Opt-in local diagnostics only. Never wait on the GPU or retain past reports.
export function createProfile(renderer:WebGLRenderer,canvas:HTMLCanvasElement){
  const gl=renderer.getContext() as WebGL2RenderingContext
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const backend=gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
  const antialias=gl.getContextAttributes()?.antialias
  const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  let pending:WebGLQuery|null=null,recording=false
  let start=0,last=0,quality:Quality|undefined,width=0,height=0
  let sim=0,ticks=0,ui=0,updates=0,draw=0,shadows=0,calls=0,triangles=0,gpu=0,samples=0
  const intervals:number[]=[]
  function reset(){
    if(pending)gl.deleteQuery(pending)
    pending=null
    start=last=sim=ticks=ui=updates=draw=shadows=calls=triangles=gpu=samples=intervals.length=0
  }
  function begin(){
    if(!timer)return
    if(pending){
      if(!gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE))return
      if(!gl.getParameter(timer.GPU_DISJOINT_EXT)){
        gpu+=gl.getQueryParameter(pending,gl.QUERY_RESULT)/1e6;samples++
      }
      gl.deleteQuery(pending);pending=null
    }
    if(intervals.length%10===0){
      pending=gl.createQuery()
      if(pending){gl.beginQuery(timer.TIME_ELAPSED_EXT,pending);recording=true}
    }
  }
  function end(refresh:boolean){
    if(recording){gl.endQuery(timer.TIME_ELAPSED_EXT);recording=false}
    if(refresh)shadows++
    const info=renderer.info
    calls+=info.render.calls;triangles+=info.render.triangles
    const shadow=String(renderer.shadowMap.enabled)
    if(canvas.dataset.shadows!==shadow)canvas.dataset.shadows=shadow
    if(intervals.length%30===0){
      canvas.dataset.drawCalls=String(info.render.calls)
      canvas.dataset.triangles=String(info.render.triangles)
      canvas.dataset.geometries=String(info.memory.geometries)
    }
  }
  function frame(now:number,preset:Quality,paused:boolean){
    if(paused||quality!==preset||width!==canvas.width||height!==canvas.height){
      reset();quality=preset;width=canvas.width;height=canvas.height
    }
    if(paused)return
    if(!start){last=start=now;return}
    intervals.push(now-last);last=now
    const ms=now-start,n=intervals.length
    if(ms<10000&&n<4096)return
    intervals.sort((a,b)=>a-b)
    console.info('Seabrook profile',JSON.stringify({
      backend,antialias,preset,viewport:[canvas.clientWidth,canvas.clientHeight],dpr:devicePixelRatio,
      ratio:renderer.getPixelRatio(),buffer:[width,height],ms,frames:n,fps:n*1000/ms,
      p95ms:intervals[Math.ceil(n*.95)-1],tickMs:ticks?sim/ticks:null,hudMs:updates?ui/updates:null,
      drawCpuMs:draw/n,gpuMs:samples?gpu/samples:null,samples,shadows,
      calls:calls/n,triangles:triangles/n,...renderer.info.memory
    },(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v))
    reset();start=last=now
  }
  return {begin,end,frame,reset,
    tick(ms:number){sim+=ms;ticks++},hud(ms:number){ui+=ms;updates++},render(ms:number){draw+=ms}}
}
