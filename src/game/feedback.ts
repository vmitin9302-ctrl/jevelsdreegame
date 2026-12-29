import { cheers,feel as f,type Quality } from '../config/feel'
import { scoring,size } from '../config/tuning'
import { col,kind,row,Bomb,Rainbow } from '../core/board'
import type { Step } from '../core/play'
import { cue } from '../ui/audio'
import { gem,icon } from '../ui/components'
import type { Wave } from './timing'

export type Reaction={shake:boolean;vibration:boolean;quality:Quality}
export type Ending='won'|'lost'|'active'
export function sound(s:Step,w:Wave,haptic:boolean){
  const lift=Math.min(f.maxLift,s.chain-1)
  const k=kind(s.tiles[s.activated[0]])
  const hit=k===Bomb?'bomb':k===Rainbow?'prism':k>0?'line':'pop'
  cue(s.combo==='prism'?'spectrum':s.combo??hit,1+f.pitch*lift,.85+f.gain*lift)
  if(s.damaged.length)cue('layer')
  if(w.slow)cue('stinger',1+lift*f.pitch)
  if(haptic){
    try{navigator.vibrate?.(f.haptics[w.strength])}catch{ /* Haptics are optional. */ }
  }
}

export class Feedback {
  private box:HTMLElement
  constructor(private board:HTMLElement,canSpeed:boolean,fast:()=>void){
    this.box=document.createElement('div')
    this.box.className='feedback'
    this.box.setAttribute('aria-hidden','true')
    board.append(this.box)
    if(canSpeed){
      const btn=document.createElement('button')
      btn.className='btn wood speed'
      btn.type='button'
      btn.textContent='2×'
      btn.setAttribute('aria-label','Ускорить вдвое')
      btn.onclick=fast
      board.append(btn)
    }
  }
  speed(){
    this.board.querySelector('.speed')?.classList.add('armed')
    for(const a of this.box.getAnimations({subtree:true}))a.playbackRate=f.fast
  }
  wave(s:Step,w:Wave,rate:number){
    const points=s.removed.length*scoring.perGem*Math.min(scoring.chainCap,s.chain)
    const pos=(n:number)=>Math.min(79,Math.max(21,(n+.5)*100/size))
    const title=s.combo?cheers[s.combo]:s.chain>=3?'Фантастика!':s.activated.length?'Невероятно!':'Отлично!'
    const extra=s.chain>1?' · ×'+s.chain:''
    this.box.querySelector('.points')?.remove()
    this.box.insertAdjacentHTML('beforeend',`<strong class="points" style="left:${pos(col(w.origin))}%;top:${pos(row(w.origin))}%">
      +${points} очков${extra}</strong>`)
    const label=this.box.querySelector<HTMLElement>('.points')!
    label.animate([{opacity:0,transform:'translateY(2cqw)'},{opacity:1,offset:.12},
      {opacity:1,offset:.7},{opacity:0,transform:'translateY(-9cqw)'}],{duration:f.score/rate,fill:'forwards'})
    if(!w.slow)return
    this.box.insertAdjacentHTML('beforeend',`<div class="praise">${icon(12,'glints')}<i class="portrait"></i><b>${title}</b><i class="portrait spark"></i></div>`)
    this.box.querySelector('.praise')!.animate([{transform:'scale(.35)',opacity:0},{transform:'scale(1.05)',opacity:1,offset:.17},
      {transform:'scale(1)',opacity:1,offset:.73},{transform:'translateY(-3cqw)',opacity:0}],{duration:f.banner/rate,fill:'forwards'})
  }
  award(){
    for(let i=0;i<6;i++){
      this.box.insertAdjacentHTML('beforeend',gem(i%2?10:11))
      const gemNode=this.box.lastElementChild!
      gemNode.animate([{transform:'scale(.35)',opacity:0},
        {transform:`translate(${(i-2.5)*12}cqw,-14cqw) scale(1.4)`,opacity:1,offset:.4},
        {transform:'translate(-21cqw,-62cqw) scale(.65)',opacity:0}],{duration:f.win*.72,delay:f.win*(.08+i*.034),fill:'both'})
    }
  }
  remove(){
    this.box.remove()
    this.board.querySelector('.speed')?.remove()
  }
}
