import { feel,type Quality } from '../config/feel'

export class QualityMonitor {
  private count=0
  private total=0
  private slow=false
  frame(dt:number){
    if(this.slow||dt<=0)return
    this.total+=dt
    if(++this.count===feel.autoSample){
      this.slow=this.total>feel.autoFrame*this.count
      this.total=this.count=0
    }
  }
  resolve(q:Quality){return q==='auto'?(this.slow?'low':'high'):q}
}

// A single clock owns a move, including its final award. No hidden-tab timeouts.
export class Playback {
  speed=1
  skipped=false
  private finish?:()=>void
  private hidden=()=>{if(document.hidden)this.skip()}
  constructor(private monitor:QualityMonitor){
    document.addEventListener('visibilitychange',this.hidden)
    this.hidden()
  }
  skip(){this.skipped=true;this.finish?.()}
  close(){document.removeEventListener('visibilitychange',this.hidden)}
  fast(){this.speed=feel.fast}
  play(ms:number,update:(elapsed:number)=>void){
    if(this.skipped)return
    return new Promise<void>(done=>{
      let last=performance.now(),elapsed=0,id=0
      const end=()=>{
        cancelAnimationFrame(id)
        this.finish=undefined
        done()
      }
      this.finish=end
      const tick=(now:number)=>{
        const dt=Math.max(0,now-last)
        this.monitor.frame(dt)
        elapsed+=dt*this.speed
        last=now
        update(Math.min(elapsed,ms))
        if(elapsed>=ms)end()
        else id=requestAnimationFrame(tick)
      }
      tick(last)
    })
  }
}
