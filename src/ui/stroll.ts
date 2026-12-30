import { patrol } from '../core/stroll'

export function roaming(button:HTMLElement,pet:HTMLElement){
  const position=patrol(Number(pet.dataset.pet))
  let elapsed=0
  return (dt:number)=>{
    if(button.matches(':active,:focus-visible'))return
    elapsed+=dt
    const {x,y,right,moving}=position(elapsed)
    button.style.transform=`translate(${x}cqw,${y}cqh)`
    pet.classList.toggle('stride',moving)
    pet.classList.toggle('right',right)
  }
}
