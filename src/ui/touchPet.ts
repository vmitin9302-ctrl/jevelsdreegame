import { care } from '../core/pets'
import type { Save } from '../core/save'
import { ru } from '../content/ru'
import { petVoice } from './audio'
import { gem } from './components'

// Keep a moving animal under the finger. A stroke must not also open its card.
export function touchPet(button:HTMLElement,stroke:()=>void,tap=false){
  let down:PointerEvent|undefined,handled=false
  button.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    down=e
    handled=false
    button.setPointerCapture(e.pointerId)
    button.classList.add('held')
  }
  button.onpointermove=e=>{
    if(!down||e.pointerId!==down.pointerId||handled)return
    if(Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>=13){
      handled=true
      stroke()
    }
  }
  button.onpointerup=button.onpointercancel=e=>{
    if(!down||down.pointerId!==e.pointerId)return
    button.classList.remove('held')
    if(e.type==='pointerup'&&!handled&&e.timeStamp-down.timeStamp>=420){
      handled=true
      stroke()
    }
    down=undefined
  }
  button.onclick=e=>{
    if(handled&&e.detail)e.stopPropagation()
    else if(tap)stroke()
    handled=false
  }
}

export function affection(p:Save,i:number,kind:'brush'|'play'|'pet',button:HTMLElement,save:()=>void){
  const pet=p.land.pets[i],love=pet.love,coins=p.coins
  if(!button.isConnected||!care(p,i,kind,Date.now()))return ''
  save()
  petVoice(i)
  button.querySelector('.affection')?.remove()
  const message=`+${pet.love-love}${p.coins>coins?' · +'+(p.coins-coins)+' монет':''}`
  button.insertAdjacentHTML('beforeend',`<span class="affection" role="status">${gem(0)}${message}</span>`)
  return ru.friend+' '+message
}

export function greetWalkers(root:HTMLElement,p:Save,save:()=>void){
  for(const button of root.querySelectorAll<HTMLElement>('.critter[data-route]')){
    const animal=button.querySelector<HTMLElement>('.animal')!
    const i=Number(animal.dataset.pet)
    touchPet(button,()=>{
      if(button.classList.contains('greeting'))return
      button.classList.add('greeting')
      animal.classList.remove('stride')
      affection(p,i,'pet',button,save)
      window.setTimeout(()=>button.classList.remove('greeting'),920)
    })
  }
}
