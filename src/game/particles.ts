import Phaser from 'phaser'
import { feel as f } from '../config/feel'
import type { Step } from '../core/play'
import { size } from '../config/tuning'
import { col,row } from '../core/board'
import { unit,type Wave } from './timing'

export const width=800,cell=width/size
export const x=(i:number)=>(col(i)+.5)*cell
export const y=(i:number)=>(row(i)+.5)*cell

// Every track references a frame of the same generated atlas.
export class Particles {
  private pool:ReturnType<Particles['slot']>[]=[]
  private used=0
  highWater=0
  limit:number=f.peak
  readonly layer:Phaser.GameObjects.Layer
  constructor(private scene:Phaser.Scene){
    this.layer=scene.add.layer().setDepth(10)
    for(let i=0;i<f.peak;i++)this.pool.push(this.slot())
  }
  private slot(){
    const image=this.scene.add.image(0,0,'glints',0).setVisible(false)
    this.layer.add(image)
    return {image,left:0,top:0,start:0,ms:0,w:0,h:0,dx:0,dy:0,angle:0,grow:0,spin:0,gravity:0}
  }
  clear(){
    for(let i=0;i<this.used;i++)this.pool[i].image.setVisible(false)
    this.used=0
  }
  add(frame:number,cx:number,cy:number,start:number,ms:number,w:number,h=w,grow=0,
    dx=0,dy=0,spin=0,angle=0,gravity=0){
    if(this.used>=this.limit)return
    const obj=this.pool[this.used++]
    this.highWater=Math.max(this.highWater,this.used)
    obj.image.setFrame(frame).setVisible(false)
      .setBlendMode(frame===7||frame===8||frame===9?Phaser.BlendModes.NORMAL:Phaser.BlendModes.ADD)
    obj.left=cx;obj.top=cy;obj.start=start;obj.ms=ms;obj.w=w;obj.h=h;obj.grow=grow
    obj.dx=dx;obj.dy=dy;obj.angle=angle;obj.spin=spin;obj.gravity=gravity
  }
  burst(s:Step,w:Wave){
    if(w.strength&&s.combo!=='prism')this.add(1,x(w.origin),y(w.origin),0,f.flash,cell*3.8,cell*3.8,.65)
    for(let n=0;n<s.removed.length;n++){
      const i=s.removed[n]
      this.add(3,x(i),y(i),w.delays[n],f.pop,cell*f.sparkle,cell*f.sparkle,.65,0,0,72)
    }
    for(let k=0;k<f.particles;k++){
      for(let n=0;n<s.removed.length&&this.used<this.limit;n++){
        const i=s.removed[n],a=(k+.2)*Math.PI*2/f.particles+i,r=cell*(.75+.13*k)
        this.add(k===2?3:8,x(i),y(i),w.delays[n],f.pop*1.6,cell*.33,cell*.33,-.63,
          Math.cos(a)*r,Math.sin(a)*r-cell*.35,150,a*57,cell*.62)
      }
    }
  }
  update(time:number){
    for(let n=0;n<this.used;n++){
      const o=this.pool[n],img=o.image,t=(time-o.start)/o.ms
      if(t<0||t>=1){img.visible=false;continue}
      const p=1-(1-t)*(1-t),scale=1+o.grow*p
      img.visible=true
      img.x=o.left+o.dx*p
      img.y=o.top+o.dy*p+o.gravity*t*t
      img.displayWidth=o.w*scale
      img.displayHeight=o.h*scale
      img.angle=o.angle+o.spin*p
      img.alpha=unit(1-t*t)
    }
  }
}
