import Phaser from 'phaser'
import { decorateBoard,puppet } from './decals'
import { combos, size } from '../config/tuning'
import { Apple, Bomb, Column, Rainbow, Row, col, color, kind, row, type Board, type Pair } from '../core/board'
import type { Result, Step } from '../core/play'
import { journey } from '../config/progress'
import { cue } from '../ui/audio'

const width=800, cell=width/size
const x = (i:number) => (col(i)+0.5)*cell
const y = (i:number) => (row(i)+0.5)*cell
type Piece = Phaser.GameObjects.Container

export class Field extends Phaser.Scene {
  private pieces: Piece[] = []
  private suggest?: Phaser.Time.TimerEvent
  private rings: Phaser.GameObjects.Image[] = []
  private ready: () => void
  constructor(ready: () => void,public reduced=false) {
    super('field')
    this.ready = ready
  }
  preload() {
    for (const [key,frame] of Object.entries({gems:224,icons:224,blocks:256,riddles:256,wonders:156}))
      this.load.spritesheet(key,`./assets/art/${key}.webp`,{frameWidth:frame,frameHeight:frame})
  }
  create() { this.ready() }

  private picture(sheet:string, index:number, w:number) {
    return this.add.image(0,0,sheet,index).setDisplaySize(w,w)
  }

  private piece(v:number,i:number) {
    const type = kind(v)
    const gem = v === Apple ? 9 : type === Rainbow ? 6 : color(v)
    const p = this.add.container(x(i),y(i))
    p.add(this.picture('gems',gem,cell*0.84))
    if (type === Row || type === Column) {
      p.add(this.picture('icons',14,cell*0.8).setAngle(type===Row?0:90))
    }
    if (type === Bomb) p.add(this.picture('gems',7,cell*0.62))
    return p
  }

  private discard(){
    this.clearHint()
    this.tweens.killAll()
    // Text objects own canvas textures until destroy() runs.
    for(const child of this.children.getAll())child.destroy()
    this.pieces=[]
  }

  draw(board:Board, enter=false) {
    this.discard()
    this.pieces = board.tiles.map((v,i) => {
      if (board.ice[i]) this.picture('gems',8,cell).setPosition(x(i),y(i)).setAlpha(0.95)
      const p = this.piece(v,i)
      if (board.ice[i]) {
        p.setScale(0.74)
        if (board.ice[i]===2) p.add(this.picture('gems',8,cell*1.18).setAlpha(0.52))
      }
      if(board.field?.theme===0&&!board.field.turn&&(i+board.seed)%4===0)p.setAlpha(.33)
      if (enter&&!this.reduced) {
        const scale = p.scale
        p.setScale(0)
        this.tweens.add({ targets:p, scale, duration:250, delay:row(i)*25, ease:'Back.out' })
      }
      return p
    })
    decorateBoard(this,board,cell,this.reduced)
  }

  clearHint() {
    this.suggest?.remove()
    for (const ring of this.rings) {
      this.tweens.killTweensOf(ring)
      ring.destroy()
    }
    this.rings = []
  }

  highlight(cells:number[], delay=0) {
    this.clearHint()
    this.suggest = this.time.delayedCall(delay,()=>{
      for (const i of cells) {
        const light = this.picture('icons',15,cell*1.2).setPosition(x(i),y(i)).setDepth(4).setBlendMode(Phaser.BlendModes.ADD).setAlpha(.72)
        this.rings.push(light)
        if(!this.reduced)this.tweens.add({ targets:light, alpha:0.3, duration:480, yoyo:true, repeat:-1 })
      }
    })
  }

  private wait(ms:number) {
    return new Promise<void>(done => this.time.delayedCall(ms,done))
  }

  private effect(step:Step) {
    const combo=step.combo
    const at=step.activated[1] ?? step.activated[0]
    const type=kind(step.tiles[step.activated[0]])
    const pitch=1+0.07*Math.min(5,step.chain-1)
    cue(combo ?? (type===Bomb?'bomb':type===Rainbow?'prism':type>0?'line':'pop'),pitch)
    const flash=(i:number,w:number,h:number,spin=0,frame=15)=>{
      const light=this.picture('icons',frame,cell).setPosition(x(i),y(i)).setBlendMode(Phaser.BlendModes.ADD)
      this.tweens.add({ targets:light,displayWidth:w,displayHeight:h,alpha:0,angle:spin,duration:combo?325:160 })
    }
    const beam=(i:number,horizontal:boolean)=>{
      flash(i,horizontal?width*2:cell*0.7,horizontal?cell*0.7:width*2,0,14)
    }
    if (combo==='cross' || combo==='sweep') {
      const radius=(combos[combo].rows-1)/2
      for (let offset=-radius;offset<=radius;offset++) {
        if (row(at)+offset>=0 && row(at)+offset<size) beam(at+offset*size,true)
        if (col(at)+offset>=0 && col(at)+offset<size) beam(at+offset,false)
      }
    } else if (combo==='blast') flash(at,cell*7,cell*7,130)
    else if (combo==='prism') {
      flash(at,width*2,width*2,280)
      for (const i of step.removed) if (i%2) flash(i,cell*2,cell*2,140,11)
    } else {
      for (const i of step.activated) {
        const k=kind(step.tiles[i])
        if (k===Row || k===Column) beam(i,k===Row)
        if (k===Bomb) flash(i,cell*3.6,cell*3.6,125)
        if (k===Rainbow) flash(i,width,width,175)
      }
    }
  }

  rest() {
    this.game.loop.sleep()
    this.discard()
    this.time.removeAllEvents()
    surface.remove()
    this.cameras.main.resetFX()
    this.time.timeScale=this.tweens.timeScale=1
  }

  fast() {
    this.time.timeScale=15
    this.tweens.timeScale=15
  }
  async animate(pair:Pair|null, result:Result|null) {
    const speed=this.reduced?30:Math.max(1,((pair?120:0)+(result?.steps.length??0)*425)/journey.animationMs)
    this.tweens.timeScale=this.time.timeScale=speed
    try {
      await this.playSteps(pair,result)
    } finally { this.time.timeScale=this.tweens.timeScale=1 }
  }
  private async playSteps(pair:Pair|null,result:Result|null) {
    if(this.reduced) {
      if(result){cue(result.steps[0]?.combo??'pop');this.draw(result.board)}
      return
    }
    this.clearHint()
    const end=performance.now()+journey.animationMs
    if (pair) {
      for (const [i,j] of [pair,[pair[1],pair[0]]]) {
        this.tweens.add({targets:this.pieces[i],x:x(j),y:y(j),duration:115,yoyo:!result})
      }
      await this.wait(result?120:245)
    }
    if (!result) return
    for (const step of result.steps) {
      if(performance.now()>=end)break
      this.draw({...result.board,tiles:step.tiles,ice:step.ice,field:step.field})
      if(step.damaged.length) {
        cue('layer')
        for(const i of step.damaged)this.tweens.add({targets:this.pieces[i],x:x(i)+7,duration:40,repeat:1,yoyo:true})
      }
      const h=step.field?.hazard
      if(h?.kind==='frog'&&!result.board.field?.hazard)puppet(this,'blocks',11,14,x(h.at),y(h.at),cell,'banish',false)
      this.effect(step)
      for (const i of step.removed) {
        const spark = this.picture('gems',15,cell).setPosition(x(i),y(i))
        this.tweens.add({targets:spark, angle:48,alpha:0,displayWidth:cell*1.5,displayHeight:cell*1.5,duration:180})
        this.tweens.add({targets:this.pieces[i],scale:0,ease:'Back.in',duration:155})
      }
      await this.wait(Math.min(step.combo?335:175,Math.max(0,end-performance.now())*this.time.timeScale))
      if(performance.now()>=end)break
      this.draw({...result.board,tiles:step.after})
      step.origins.forEach((from,i) => {
        const p=this.pieces[i]
        if (from!==i) {
          p.y = y(from)
          this.tweens.add({targets:p,y:y(i),duration:210,ease:'Bounce.out'})
        }
        if (step.created.includes(from)) this.tweens.add({targets:p,scale:1.25,yoyo:true,duration:90})
      })
      await this.wait(Math.min(218,Math.max(0,end-performance.now())*this.time.timeScale))
    }
    this.draw(result.board,result.shuffled)
    if(result.changed.length) {
      cue('trap')
      const h=result.board.field?.hazard
      if(h?.kind==='frog')puppet(this,'blocks',11,14,x(h.at),y(h.at),cell,'eat',false)
      for(const i of result.changed)this.tweens.add({targets:this.pieces[i],scale:.6,yoyo:true,duration:90})
    }
  }
}

// Phaser attaches document-level visibility listeners for each Game instance.
const surface=document.createElement('div')
surface.style.width=surface.style.height='100%'
let shared:Field|undefined

export async function mount(parent:HTMLElement,reduced=false) {
  parent.append(surface)
  if(shared){
    shared.reduced=reduced
    shared.game.loop.wake()
    return shared
  }
  shared=await new Promise<Field>(ready => {
    const field = new Field(()=>ready(field),reduced)
    new Phaser.Game({ type:Phaser.CANVAS, parent:surface, width,height:width,transparent:true,banner:false,
      audio:{ noAudio:true }, input:{ keyboard:false,mouse:false,touch:false }, scene:field,
      render:{ antialias:true }, fps:{ target:60 } })
  })
  return shared
}
