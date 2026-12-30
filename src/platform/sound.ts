import type {Preferences} from './preferences'

// A continuous two-voice bed avoids loading or decoding audio assets.
export function soundscape(p:Preferences){
  let ctx:AudioContext|undefined,master:GainNode,engine:OscillatorNode
  let active=true
  function mix(){
    if(ctx)master.gain.setTargetAtTime(active&&!p.muted?p.volume/100:0,ctx.currentTime,.035)
  }
  function unlock(){
    if(p.muted||!active||!window.AudioContext)return
    if(!ctx){
      ctx=new AudioContext();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
      for(const hz of [52,107]){
        const osc=ctx.createOscillator(),gain=ctx.createGain()
        osc.frequency.value=hz;gain.gain.value=hz===52?.025:.009
        osc.connect(gain);gain.connect(master);osc.start()
        if(hz===52)engine=osc
      }
    }
    if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
    mix()
  }
  function cue(kind:'build'|'reward'){
    if(!ctx||!active||p.muted||ctx.state!=='running')return
    const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime
    osc.type=kind==='reward'?'sine':'triangle';osc.frequency.setValueAtTime(kind==='reward'?523:180,now)
    osc.frequency.exponentialRampToValueAtTime(kind==='reward'?784:260,now+.12)
    gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.09,now+.015)
    gain.gain.exponentialRampToValueAtTime(.001,now+.23);osc.connect(gain);gain.connect(master)
    osc.onended=()=>{osc.disconnect();gain.disconnect()};osc.start();osc.stop(now+.25)
  }
  return {unlock,mix,cue,active(value:boolean){
    active=value;mix()
    if(!ctx)return
    if(!value&&ctx.state==='running')void ctx.suspend().catch(()=>{})
    else if(value&&!p.muted&&ctx.state==='suspended')void ctx.resume().catch(()=>{})
  },thrust(flying:boolean){
    if(ctx)engine.frequency.setTargetAtTime(flying?93:52,ctx.currentTime,.7)
  }}
}
