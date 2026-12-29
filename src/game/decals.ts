import type Phaser from 'phaser'
import { obstacles } from '../config/obstacles'
import { hazardRules } from '../config/traps'
import { paths } from '../config/mechanics'
import { constellation, sentinels } from '../config/chapters'
import { Apple, col, row, type Board } from '../core/board'
import { size } from '../config/tuning'
import { pose } from '../core/rig/pose'
import clips from '../content/petClips.json'

export function puppet(scene:Phaser.Scene,sheet:string,head:number,body:number,x:number,y:number,cell:number,
  act:'idle'|'eat'|'angry'|'banish',reduced:boolean) {
  const torso=scene.add.container(x,y)
  const pic=(id:number)=>scene.add.image(0,0,sheet,id).setDisplaySize(cell*.85,cell*.85)
  const face=pic(head)
  torso.add([pic(body).setY(cell*.17),face])
  const clip=clips[act]
  const dial={t:0}
  const set=()=>{
    const [u,v,a]=pose(clip.tracks.torso,dial.t)
    torso.setPosition(x+u*cell/100,y+v*cell/100).setAngle(a)
    const [dx,dy,angle]=pose(clip.tracks.face,dial.t)
    face.setPosition(dx*cell/100,(dy-19)*cell/100).setAngle(angle)
  }
  set()
  if(!reduced)scene.tweens.add({targets:dial,t:clip.duration,duration:clip.duration,repeat:-1,onUpdate:set})
}

export function decorateBoard(scene:Phaser.Scene,b:Board,unit:number,reduced:boolean) {
  const f=b.field
  if(!f)return
  const px=(i:number)=>(col(i)+.5)*unit,py=(i:number)=>(row(i)+.5)*unit
  const tile=(sheet:string,id:number,i:number,scale=1)=>
    scene.add.image(px(i),py(i),sheet,id).setDisplaySize(scale*unit,scale*unit)
  const mark=(i:number,value:number,offset=0)=>{
    scene.add.text(px(i)+offset,py(i)+offset,String(value),{
      fontFamily:'Nunito Variable, sans-serif',fontSize:unit*.36,color:'#fff4ba',stroke:'#472113',strokeThickness:7
    }).setOrigin(.5)
  }
  for(const k of f.motion) {
    if(k==='dual')continue
    const coords=k==='lift'?paths[k].flatMap(x=>[x,x+size-1]):paths[k]
    for(const i of coords)tile('riddles',({portal:7,spring:8,belt:9,lift:10})[k],i,.55).setPosition(px(i)-unit*.22,py(i)+unit*.22)
  }
  for(let i=0;i<f.blocks.length;i++) {
    const ob=f.blocks[i]
    if(ob){
      const alpha=ob.kind==='chain'?0.78:ob.kind==='grass'||ob.kind==='ice'||ob.kind==='mud'?0.74:1
      tile('blocks',obstacles.indexOf(ob.kind),i).setAlpha(alpha)
      if(ob.elite)tile('wonders',10,i,.48).setPosition(px(i)-unit*.25,py(i)-unit*.26)
      if(ob.hp>1)mark(i,ob.hp,unit*.21)
    }
    if(b.tiles[i]===Apple&&f.quest==='rescue')tile('riddles',1,i,.85)
  }
  if(f.quest==='lights'||f.quest==='trial'||f.quest==='water'||f.quest==='runes') {
    const mode=f.quest
    constellation(mode,!!f.alternate).forEach((cell,index)=>{
      const lit=!f.targets.includes(cell)
      const base=tile('riddles',mode==='runes'?4:mode==='water'?3:2,cell,.7)
      base.setPosition(px(cell)-unit*.16,py(cell)-unit*.15).setAlpha(lit?.88:.72)
      if(lit)base.setTint(0xffdc61)
      else if(mode==='runes'||mode==='water')mark(cell,index+1)
      else base.setTint(0x997395)
      if(!reduced&&f.targets[0]===cell)scene.tweens.add({targets:base,alpha:.35,duration:550,yoyo:true,repeat:-1})
    })
  }
  const h=f.hazard
  if(h) {
    for(const i of h.aim)if(h.left===1){
      const glow=tile('icons',15,i).setAlpha(.57)
      if(!reduced)scene.tweens.add({targets:glow,alpha:.16,duration:320,repeat:-1,yoyo:true})
    }
    if(h.kind==='frog')puppet(scene,'blocks',11,14,px(h.at),py(h.at),unit,h.left===1?'angry':'idle',reduced)
    else tile('blocks',hazardRules[h.kind].frame,h.at,.7)
    mark(h.at,h.left,-unit*.23)
  }
  if(f.quest==='keeper'&&f.boss)tile('wonders',sentinels[f.boss].portrait,7,.82)
  else if(f.quest==='keeper')puppet(scene,'riddles',5,6,px(7)+unit*.23,py(7)-unit*.2,unit*.57,f.done===2?'angry':'idle',reduced)
}
