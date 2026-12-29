import Phaser from 'phaser'
import { size } from '../config/tuning'
import { Apple, Bomb, Column, Rainbow, Row, col, color, kind, row, type Board, type Pair } from '../core/board'
import type { Result } from '../core/play'

const width=768, cell=width/size
const x = (i:number) => (col(i)+0.5)*cell
const y = (i:number) => (row(i)+0.5)*cell
type Piece = Phaser.GameObjects.Container

export class Field extends Phaser.Scene {
  private pieces: Piece[] = []
  private suggest?: Phaser.Time.TimerEvent
  private rings: Phaser.GameObjects.Image[] = []
  private ready: () => void
  constructor(ready: () => void) {
    super('field')
    this.ready = ready
  }
  preload() {
    for (const key of ['gems','icons'])
      this.load.spritesheet(key,`./assets/art/${key}.webp`,{frameWidth:224,frameHeight:224})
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

  draw(board:Board, enter=false) {
    this.clearHint()
    this.tweens.killAll()
    this.children.removeAll(true)
    this.pieces = board.tiles.map((v,i) => {
      if (board.ice[i]) this.picture('gems',8,cell).setPosition(x(i),y(i)).setAlpha(0.95)
      const p = this.piece(v,i)
      if (board.ice[i]) {
        p.setScale(0.74)
        if (board.ice[i]===2) p.add(this.picture('gems',8,cell*1.18).setAlpha(0.52))
      }
      if (enter) {
        const scale = p.scale
        p.setScale(0)
        this.tweens.add({ targets:p, scale, duration:250, delay:row(i)*25, ease:'Back.out' })
      }
      return p
    })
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
        const light = this.picture('icons',15,cell*1.16).setPosition(x(i),y(i)).setDepth(-1)
        this.rings.push(light)
        this.tweens.add({ targets:light, alpha:0.3, duration:480, yoyo:true, repeat:-1 })
      }
    })
  }

  private wait(ms:number) {
    return new Promise<void>(done => this.time.delayedCall(ms,done))
  }

  async animate(pair:Pair|null, result:Result|null) {
    this.clearHint()
    if (pair) {
      for (const [i,j] of [pair,[pair[1],pair[0]]]) {
        this.tweens.add({targets:this.pieces[i],x:x(j),y:y(j),duration:115,yoyo:!result})
      }
      await this.wait(result?120:245)
    }
    if (!result) return
    for (const step of result.steps) {
      this.draw({...result.board,tiles:step.tiles,ice:step.ice})
      for (const i of step.removed) {
        const spark = this.picture('gems',15,cell).setPosition(x(i),y(i))
        this.tweens.add({targets:spark, angle:48,alpha:0,displayWidth:cell*1.5,displayHeight:cell*1.5,duration:180})
        this.tweens.add({targets:this.pieces[i],scale:0,ease:'Back.in',duration:155})
      }
      await this.wait(175)
      this.draw({...result.board,tiles:step.after})
      step.origins.forEach((from,i) => {
        const p=this.pieces[i]
        if (from!==i) {
          p.y = y(from)
          this.tweens.add({targets:p,y:y(i),duration:210,ease:'Bounce.out'})
        }
        if (step.created.includes(from)) this.tweens.add({targets:p,scale:1.25,yoyo:true,duration:90})
      })
      await this.wait(218)
    }
    this.draw(result.board,result.shuffled)
  }
}

export function mount(parent:HTMLElement) {
  return new Promise<Field>(ready => {
    const field = new Field(()=>ready(field))
    new Phaser.Game({ type:Phaser.CANVAS, parent, width,height:width,transparent:true,banner:false,
      audio:{ noAudio:true }, input:{ keyboard:false,mouse:false,touch:false }, scene:field,
      render:{ antialias:true }, fps:{ target:60 } })
  })
}
