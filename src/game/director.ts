import { feel as f } from '../config/feel'
import { Apple,color,type Pair } from '../core/board'
import type { Result,Step } from '../core/play'
import { Playback,QualityMonitor } from './clock'
import { Feedback,sound,type Ending,type Reaction } from './feedback'
import { specials } from './specials'
import { cell,Particles,width,x,y } from './particles'
import { eased,fall,phase,timings,unit,type Wave } from './timing'
import type { Field } from './view'
import { cue } from '../ui/audio'
import { puppet } from './decals'

export class Director {
  readonly fx:Particles
  private monitor=new QualityMonitor()
  private clock?:Playback
  private ui?:Feedback
  constructor(private scene:Field){
    this.fx=new Particles(scene)
  }
  get playing(){return !!this.clock}
  fast(){
    if(this.clock?.speed!==1)return
    this.clock.fast()
    this.ui?.speed()
  }
  stop(){this.clock?.skip()}
  private swap(clock:Playback,[a,b]:Pair,valid:boolean){
    const left=this.scene.pieces[a],right=this.scene.pieces[b]
    const duration=valid?f.exchange:f.reject
    return clock.play(duration,t=>{
      const p=valid?eased(t/duration):Math.sin(t/duration*Math.PI)
      const dx=(x(b)-x(a))*p,dy=(y(b)-y(a))*p
      left.setPosition(x(a)+dx,y(a)+dy)
      right.setPosition(x(b)-dx,y(b)-dy)
    })
  }
  private async reveal(clock:Playback,s:Step,w:Wave){
    const view=this.scene,from=s.previous??s.tiles
    const targets=s.converted??s.removed.filter(i=>color(from[i])===s.target)
    const original=s.converted?.map(i=>view.piece(from[i],i))
    const scales=targets.map(i=>view.pieces[i].scale)
    for(let n=0;n<targets.length;n++){
      const i=targets[n]
      if(original)view.pieces[i].visible=false
      this.fx.add(3,x(i),y(i),n*f.fan/targets.length,f.flash,cell,cell,.8,0,0,94)
    }
    cue('prism',1.34,.54)
    await clock.play(w.lead/w.rate,elapsed=>{
      const t=elapsed*w.rate
      this.fx.update(t)
      for(let n=0;n<targets.length;n++){
        const p=view.pieces[targets[n]],q=t-n*f.fan/targets.length
        if(original){
          original[n].visible=q<0
          p.visible=q>=0
        }
        p.scale=scales[n]*(1+.23*Math.sin(Math.PI*unit(q/f.convert)))
      }
    })
    this.fx.clear()
    for(let n=0;n<targets.length;n++){
      const p=view.pieces[targets[n]]
      p.visible=true
      p.scale=scales[n]
      original?.[n].destroy()
    }
  }
  private async wave(clock:Playback,result:Result,s:Step,w:Wave,prefs:Reaction,onClear?:(step:Step)=>void){
    const view=this.scene,cam=view.cameras.main
    this.fx.limit=this.monitor.resolve(prefs.quality)==='low'?f.low:f.peak
    view.draw({...result.board,tiles:s.tiles,ice:s.ice,field:s.field})
    if(w.lead)await this.reveal(clock,s,w)
    if(clock.skipped)return
    const pieces=view.pieces,scale=pieces.map(p=>p.scale),alpha=pieces.map(p=>p.alpha)
    const fallAt=f.anticipate+f.pop+w.spread
    const hazard=s.field?.hazard
    if(hazard?.kind==='frog'&&!result.board.field?.hazard)
      puppet(view,'blocks',11,14,x(hazard.at),y(hazard.at),cell,'banish',false)
    specials(this.fx,s,w)
    this.fx.burst(s,w)
    const onImpact=!s.field&&!s.removed.some(i=>s.ice[i]||s.tiles[i]===Apple)
    let hit=false,dropped=false
    await clock.play((w.length-w.lead)/w.rate,elapsed=>{
      const t=phase(elapsed*w.rate,w.slow),since=t-f.anticipate
      if(!hit&&since>=0){
        hit=true
        sound(s,w,prefs.vibration)
        this.ui!.wave(s,w,clock.speed)
        if(onImpact)onClear?.(s)
      }
      const pulse=since<0?0:1-unit(since/f.pop)
      if(w.strength){
        cam.setZoom(1+(f.zoom[w.strength]-1)*pulse)
        if(prefs.shake)cam.setScroll(Math.sin(since*.36)*width*f.shake[w.strength]*pulse,
          Math.cos(since*.31)*width*f.shake[w.strength]*pulse)
      }
      if(t<fallAt){
        for(let n=0;n<s.removed.length;n++){
          const i=s.removed[n],p=pieces[i],age=t-w.delays[n]
          if(age<0)continue
          const pop=unit((age-f.anticipate)/f.pop)
          if(s.tiles[i]===Apple)p.y=y(i)+cell*.96*pop
          p.scale=scale[i]*(1+(f.scale-1)*unit(age/f.anticipate))*(1-eased(pop))
          p.alpha=alpha[i]*(1-pop*pop)
        }
        for(let n=0;n<s.damaged.length;n++){
          const i=s.damaged[n]
          pieces[i].x=x(i)+pulse*Math.sin(since*.13)*cell*.065
        }
        this.fx.update(since)
        return
      }
      if(!dropped){
        dropped=true
        if(!onImpact)onClear?.(s)
        const next=result.steps[s.chain]
        view.draw({...result.board,tiles:s.after,ice:next?.ice??result.board.ice,field:next?.field??result.board.field},
          false,s.removed.filter(i=>s.tiles[i]===Apple))
      }
      const u=unit((t-fallAt)/f.fall),p=fall(u)
      for(let i=0;i<s.origins.length;i++){
        const from=s.origins[i],piece=view.pieces[i]
        if(from!==i)piece.y=y(i)+(y(from)-y(i))*(1-p)
        if(s.created.includes(from))piece.scale=1+Math.sin(Math.PI*u)*.24
      }
    })
    cam.setZoom(1).setScroll(0,0)
  }
  async run(board:HTMLElement,pair:Pair|null,result:Result|null,ending:Ending,prefs:Reaction,onClear?:(step:Step)=>void){
    const clock=this.clock=new Playback(this.monitor),view=this.scene
    const steps=result?.steps??[],reduced=view.reduced
    this.fx.highWater=0
    view.clearHint()
    view.tweens.killAll()
    const ui=this.ui=new Feedback(board,!reduced&&(steps.length>1||!!steps[0]?.combo),()=>this.fast())
    try{
      if(clock.skipped)return
      if(reduced){
        if(result){
          const first=steps[0]
          if(first)sound(first,timings([first],pair)[0],prefs.vibration)
          await clock.play(f.fade,t=>{
            view.cameras.main.alpha=1-.26*Math.sin(t*Math.PI/f.fade)
          })
        }
        return
      }
      if(!clock.skipped&&pair&&pair[0]!==pair[1])await this.swap(clock,pair,!!result)
      if(!result)return
      const waves=timings(steps,pair)
      for(let i=0;i<steps.length&&!clock.skipped;i++)await this.wave(clock,result,steps[i],waves[i],prefs,onClear)
      if(!clock.skipped&&result.changed.length)cue('trap')
      if(!clock.skipped&&ending!=='active'){
        const won=ending==='won',ms=won?f.win:f.loss
        if(won)ui.award()
        await clock.play(ms,t=>{view.cameras.main.alpha=1-.8*eased(unit(t/ms*1.7))})
      }
    }finally{
      board.dataset.quality=this.monitor.resolve(prefs.quality)
      board.dataset.particles=String(this.fx.highWater)
      clock.close()
      ui.remove()
      this.ui=undefined
      this.clock=undefined
      view.cameras.main.setZoom(1).setScroll(0,0).setAlpha(1)
      if(result){
        view.draw(result.board,result.shuffled&&!clock.skipped)
        const h=result.board.field?.hazard
        if(h?.kind==='frog'&&result.changed.length&&!clock.skipped&&!reduced)
          puppet(view,'blocks',11,14,x(h.at),y(h.at),cell,'eat',false)
      }
    }
  }
}
