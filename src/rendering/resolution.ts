import {presets,type Quality} from '../platform/preferences'

// Auto samples complete one-second windows. Ignore gaps from tab suspension.
// Only change the backing buffer, never the CSS viewport or simulation clock.
export class Resolution {
  private ratio=presets.Auto.ratio
  private seconds=0
  private frames=0
  private streak=0
  resetWindow(){
    this.seconds=this.frames=this.streak=0
  }
  sample(quality:Quality,dpr:number,delta:number,paused:boolean){
    const ceiling=Math.min(dpr,presets[quality].ratio)
    if(quality!=='Auto'||paused||delta<=0||delta>=.5){
      this.resetWindow()
      if(quality!=='Auto')this.ratio=presets.Auto.ratio
      return quality==='Auto'?Math.min(ceiling,this.ratio):ceiling
    }
    this.ratio=Math.min(ceiling,this.ratio)
    this.seconds+=delta;this.frames++
    if(this.seconds>=1){
      const ms=this.seconds*1000/this.frames
      this.seconds=this.frames=0
      this.streak=ms>29?Math.min(this.streak,0)-1:ms<19?Math.max(this.streak,0)+1:0
      if(this.streak<=-2||this.streak>=6){
        this.ratio=Math.min(ceiling,Math.max(.75,this.ratio+(this.streak<0?-.125:.125)))
        this.streak=0
      }
    }
    return this.ratio
  }
}
