import { patrol } from '../core/stroll'
import { frame } from './farmArt'

export function roaming(button:HTMLElement,pet:HTMLElement){
  const species=Number(pet.dataset.pet),position=patrol(species)
  const prints=species>=7&&!document.documentElement.classList.contains('light-fx')
  let elapsed=0,lastPrint=0,side=1
  return (dt:number)=>{
    if(button.matches(':active,:focus-visible,.held,.greeting'))return
    elapsed+=dt
    const {x,y,right,moving}=position(elapsed)
    button.style.transform=`translate(${x}cqw,${y}cqh)`
    pet.classList.toggle('stride',moving)
    pet.classList.toggle('right',right)
    if(prints&&moving&&elapsed-lastPrint>390){
      const mark=document.createElement('i')
      mark.className='track'
      mark.innerHTML=frame('butterfly',3,2,2,'paw-mark')
      mark.style.transform=`translate(${x+side}cqw,${y+2}cqh) rotate(${right?38:-38}deg)`
      button.before(mark)
      mark.animate([{opacity:.88},{opacity:0}],1000).onfinish=()=>mark.remove()
      side=-side
      lastPrint=elapsed
    }
  }
}
