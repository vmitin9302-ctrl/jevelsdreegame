import Phaser from 'phaser'
import { decorateBoard } from './decals'
import { Apple, Bomb, Column, Rainbow, Row, color, kind, row, type Board, type Pair } from '../core/board'
import type { Result,Step } from '../core/play'
import { showBaskets } from './baskets'
import { cells } from '../config/tuning'
import { feel } from '../config/feel'
import { cell,width,x,y } from './particles'
import { Director } from './director'
import type { Ending,Reaction } from './feedback'

type Piece = Phaser.GameObjects.Container|Phaser.GameObjects.Image

export class Field extends Phaser.Scene {
  director!:Director
  private stones:Phaser.GameObjects.Image[]=[]
  private layer!:Phaser.GameObjects.Layer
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
  create() {
    this.director=new Director(this)
    this.layer=this.add.layer()
    for(let i=0;i<cells;i++){
      const gem=this.picture('gems',0,cell*.84).setVisible(false)
      this.layer.add(gem)
      this.stones.push(gem)
    }
    this.ready()
  }

  private picture(sheet:string, index:number, w:number) {
    return this.add.image(0,0,sheet,index).setDisplaySize(w,w)
  }

  piece(v:number,i:number) {
    const type = kind(v)
    const gem = v === Apple ? 9 : type === Rainbow ? 6 : color(v)
    const p = this.add.container(x(i),y(i))
    const idle=(node:Phaser.GameObjects.Image,angle=0)=>{
      if(!this.reduced&&!this.director.playing)this.tweens.add(angle?
        {targets:node,angle,duration:feel.orbit,repeat:-1}:
        {targets:node,alpha:.46,scaleX:node.scaleX*1.13,scaleY:node.scaleY*1.08,duration:feel.breath/2,yoyo:true,repeat:-1})
    }
    const light=(frame:number,ratio:number)=>this.picture('glints',frame,cell*ratio)
    if(type!==Rainbow)p.add(this.picture('gems',gem,cell*.84))
    if(type===Row||type===Column){
      const angle=type===Row?0:90
      const arrow=light(4,1.1).setAngle(angle)
      const beam=light(0,1.19).setAngle(angle)
      p.add([beam,arrow])
      idle(beam)
      if(!this.reduced&&!this.director.playing)this.tweens.add({targets:arrow,scaleX:arrow.scaleX*1.14,
        duration:feel.hint,yoyo:true,repeat:-1})
    }else if(type===Bomb){
      const charge=light(2,1.29)
      p.add([charge,light(5,.78)])
      idle(charge)
    }else if(type===Rainbow){
      const ring=light(7,1.18),sphere=light(6,.94)
      p.add([sphere,ring])
      idle(sphere)
      idle(ring,360)
    }
    return p
  }

  private discard(){
    this.clearHint()
    this.tweens.killAll()
    // Text objects own canvas textures until destroy() runs.
    const fx=this.director.fx
    fx.clear()
    for(const stone of this.stones)stone.visible=false
    for(const child of this.children.getAll())if(!Object.is(child,fx.layer)&&!Object.is(child,this.layer))child.destroy()
    this.pieces=[]
  }

  draw(board:Board, enter=false, caught:number[]=[]) {
    this.discard()
    showBaskets(surface.closest('.board'),board,caught)
    this.pieces = board.tiles.map((v,i) => {
      if (board.ice[i]) this.picture('gems',8,cell).setPosition(x(i),y(i)).setAlpha(0.95).setDepth(-1)
      const simple=!board.ice[i]&&v>=0&&v<10
      const p=simple?this.stones[i].setFrame(v).setDisplaySize(cell*.84,cell*.84)
        .setPosition(x(i),y(i)).setAlpha(1).setVisible(true):this.piece(v,i)
      if (board.ice[i]&&'add' in p) {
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
        const light = this.picture('icons',15,cell*1.2).setPosition(x(i),y(i)).setDepth(4).setBlendMode(Phaser.BlendModes.ADD).setAlpha(.5)
        this.rings.push(light)
        if(!this.reduced)this.tweens.add({ targets:light, alpha:0.2, duration:feel.hint, yoyo:true, repeat:-1 })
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
  animate(pair:Pair|null,result:Result|null,ending:Ending='active',prefs:Reaction={shake:true,vibration:false,quality:'auto'},onClear?:(step:Step)=>void){
    return this.director.run(surface.closest<HTMLElement>('.board')!,pair,result,ending,prefs,onClear)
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
