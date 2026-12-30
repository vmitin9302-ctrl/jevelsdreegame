import { attachment } from '../config/accessories'
import { appearance, artwork } from '../config/buildings'
import { species } from '../config/breeds'
import { ru } from '../content/ru'
import type { Save } from '../core/save'
import { button,icon } from './components'

export const pad=(s:string)=>'<div class="pair">'+s+'</div>'
export const go=(action:string,label:string,disabled=false,skin='wood')=>button('yard-'+action,label,skin,disabled)
export const frame=(sheet:string,i:number,cols=4,rows=4,cls='')=>
  `<i class="sprite ${cls}" style="background-image:url(./assets/art/${sheet}.webp);background-size:${cols*100}% ${rows*100}%;background-position:${i%cols*100/(cols-1)}% ${Math.floor(i/cols)*100/(rows-1)}%"></i>`
export const product=(i:number)=>frame(i<16?'produce':'pantry',i%16)
export function time(ms:number) {
  const s=Math.max(0,Math.ceil(ms/1000))
  if(s>=3600) return Math.floor(s/3600)+ru.hours+' '+Math.ceil(s%3600/60)+ru.minutes
  return s>=60?Math.floor(s/60)+ru.minutes+' '+s%60+ru.seconds:s+ru.seconds
}
export const timer=(end:number,start:number,now:number)=>
  `<i class="timer" data-end="${end}" data-since="${start}">${frame('life',13)}<b>${time(end-now)}</b></i>`

export function picture(i:number,rank:number,d:number) {
  const a=artwork(i,d,rank)
  const idle=i===4?frame('snow',14,4,4,'sails'):[16,17,18].includes(i)?frame('snow',15,4,4,'steam'):''
  return `<i class="building" data-actor="prop" style="--stage:${appearance.sizes[Math.max(0,rank-1)]}">
    ${frame(a.sheet,a.frame,a.cols,a.rows)}${idle}${a.overlay<0?'':frame('timber',a.overlay,4,4,'wall')}
    ${d===1?frame('life',10,4,4,'glow'):d===2?icon(11):''}</i>`
}
export function portrait(b:number) {
  return frame('pets'+Math.floor(b/4),b%4*2,2)
}
export function petArt(p:Save,i:number,gesture='idle',b=p.land.pets[i].breed) {
  const pet=p.land.pets[i], f=species[i].first+b
  const wear=(slot:number)=>{
    const [x,y,w]=attachment[slot]
    const id=pet.outfit[slot]
    return id<0?'':`<i class="wear" style="left:${x}%;top:${y}%;width:${w}%">${frame('pantry',id+8)}</i>`
  }
  const prop=gesture==='brush'?frame('life',8):gesture==='play'?frame('life',6+species[i].toy):
    gesture==='eat'?product(species[i].food):gesture==='joy'?icon(11):''
  const body=frame('pets'+Math.floor(f/4),f%4*2+1,2)
  const legs=i===4?'':`<i class="paw fore">${body}</i><i class="paw hind">${body}</i>`
  return `<i class="animal ${gesture} trick${p.kennel.families[i].trick}" data-pet="${i}" data-gesture="${gesture}">
    <i class="torso">${legs}${body}${wear(2)}
      <i class="face">${portrait(f)}${wear(0)}${wear(1)}</i>
    </i><i class="action-fx">${prop}</i></i>`
}
