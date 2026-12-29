import { feel as f } from '../config/feel'
import { combos,size } from '../config/tuning'
import { Bomb,Column,kind,Rainbow,Row,col,row } from '../core/board'
import type { Step } from '../core/play'
import { cell,width,x,y,type Particles } from './particles'
import type { Wave } from './timing'

export function specials(fx:Particles,s:Step,w:Wave){
  function beam(i:number,horizontal:boolean,start:number){
    const cx=horizontal?width/2:x(i),cy=horizontal?y(i):width/2,angle=horizontal?0:90
    fx.add(0,cx,cy,start,f.streak,width*1.17,cell*1.35,-.15,0,0,0,angle)
    fx.add(0,cx,cy,start+f.echo,f.pop,width*1.14,cell*.51,0,0,0,0,angle)
  }
  function blast(i:number,start:number,radius=1){
    const edge=cell*(radius*2+1)
    fx.add(2,x(i),y(i),start,f.pop,edge*.47,edge*.47,1.53)
    fx.add(1,x(i),y(i),start,f.flash,edge,edge,.3,0,0,64)
    fx.add(9,x(i),y(i),start+f.echo,f.pop,cell,cell,1.2,0,-cell*.23)
  }
  const combo=s.combo,at=s.activated[1]??w.origin
  if(combo==='cross'||combo==='sweep'){
    const radius=(combos[combo].rows-1)/2
    for(let d=-radius;d<=radius;d++){
      if(row(at)+d>=0&&row(at)+d<size)beam(at+d*size,true,Math.abs(d)*f.echo)
      if(col(at)+d>=0&&col(at)+d<size)beam(at+d,false,Math.abs(d)*f.echo)
    }
  }else if(combo==='blast')blast(at,0,combos.blast.radius)
  else if(combo==='prism'){
    fx.add(1,width/2,width/2,0,f.flash*.54,width*.72)
    fx.add(7,x(at),y(at),f.echo,f.streak*.75,cell*2,cell*2,9,0,0,105)
  }
  for(let n=0;n<s.activated.length;n++){
    const i=s.activated[n],k=kind(s.tiles[i])
    if(combo&&n<(s.converted?1:2))continue
    const pos=s.converted?.indexOf(i)??-1
    const start=pos>=0?f.fan*pos/s.converted!.length:n*f.fan/s.activated.length
    if(k===Row||k===Column)beam(i,k===Row,start)
    if(k===Bomb)blast(i,start)
    if(k===Rainbow)fx.add(7,x(i),y(i),start,f.pop,cell,cell,6,0,0,97)
  }
}
