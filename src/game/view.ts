import Phaser from 'phaser'
import { decorateBoard } from './decals'
import { Apple, Bomb, Column, Rainbow, Row, color, kind, row, type Board, type Pair } from '../core/board'
import type { Result } from '../core/play'
import { feel } from '../config/feel'
import { cell,width,x,y } from './particles'
import { Director } from './director'
import type { Ending,Reaction } from './feedback'

type Piece = Phaser.GameObjects.Container

export class Field extends Phaser.Scene {
  director!:Director
  pieces: Piece[] = []
  private suggest?: Phaser.Time.TimerEvent
  private rings: Phaser.GameObjects.Image[] = []
  private ready: () => void
  constructor(ready: () => void,public reduced=false) {
    super('field')
    this.ready = ready
  }
  preload() {
    for (const [key,frame] of Object.entries({gems:224,icons:224,blocks:256,riddles:256,wonders:156,glints:176}))
      this.load.spritesheet(key,`./assets/art/${key}.webp`,{frameWidth:frame,frameHeight:frame})
  }
  create() { this.director=new Director(this);this.ready() }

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
    const fx=this.director.fx
    fx.clear()
    for(const child of this.children.getAll())if(!Object.is(child,fx.layer))child.destroy()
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
        this.tweens.add({ targets:p, scale, duration:feel.enter, delay:row(i)*feel.stagger, ease:'Back.out' })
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
        if(!this.reduced)this.tweens.add({ targets:light, alpha:0.3, duration:feel.hint, yoyo:true, repeat:-1 })
      }
    })
  }

  rest() {
    this.director.stop()
    this.game.loop.sleep()
    this.discard()
    this.time.removeAllEvents()
    surface.remove()
    this.cameras.main.resetFX()
  }
  fast(){this.director.fast()}
  animate(pair:Pair|null,result:Result|null,ending:Ending='active',prefs:Reaction={shake:true,vibration:false}){
    return this.director.run(surface.closest<HTMLElement>('.board')!,pair,result,ending,prefs)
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
