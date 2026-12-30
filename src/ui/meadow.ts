import { species } from '../config/breeds'
import { nursery } from '../config/nursery'
import { ru as t } from '../content/ru'
import { hasPet } from '../core/farm'
import { tricks } from '../core/nursery'
import { hearts } from '../core/pets'
import type { Save } from '../core/save'
import type { Point } from '../core/stroll'
import { cue,petVoice } from './audio'
import { gem,roundButton } from './components'
import { frame,go,petArt } from './farmArt'
import { affection,touchPet } from './touchPet'
import './meadow.css'

const toy=(i:number)=>frame('life',6+species[i].toy)
const hint='Коснись травы, чтобы позвать. Погладь питомца или нажми на бабочку!'
const perches:Point[]=[[84,16],[12,64],[86,69],[14,18]]
const paw=()=>frame('butterfly',3,2,2,'paw-mark')

export function meadow(p:Save,i:number){
  const list=species.flatMap((_,k)=>hasPet(p,k)?[k]:[])
  const pet=p.land.pets[i],name=pet.name||t.names[i]
  const side=(d:number)=>list.length>1?go('park-'+list[(list.indexOf(i)+d+list.length)%list.length],d>0?'›':'‹'):''
  return `<header>${roundButton('yard-map',3,t.close)}<div class="pet-name">
      ${side(-1)}<h2>${name}</h2>${side(1)}</div>${go('pet-'+i,'Уход')}</header>
    <div class="friendship"></div>
    <div class="lawn">
      <button class="call" aria-label="Позвать питомца"></button>
      <button class="companion" aria-label="Погладить · ${name}">${petArt(p,i)}</button>
      <button class="butterfly" aria-label="Догнать бабочку">${frame('butterfly',0,2,2)}</button>
    </div>
    <div class="play-kit">
      <p role="status">${hint}</p>
      <div class="pet-games">
        <button class="btn green throw">${toy(i)}${t.toy[species[i].toy]}</button>
        <button class="btn wood comb">${frame('life',5)}Щётка</button>
        <button class="btn plum stunt">${gem(11)}<span></span></button>
      </div>
      <small></small>
    </div>`
}

const feedback=['Ко-ко, вот и я!','Му-у, я рядом!','Бе-е, ещё разок?','А я быстрее!','Ж-ж-ж, прилетела!','Кря! Ты звал?','Обгоню ветер!','Мур-р, я тут!','Гав! Догоняй!']

export function playTogether(root:HTMLElement,p:Save,i:number,save:()=>void){
  const get=(selector:string)=>root.querySelector<HTMLElement>('.meadow '+selector)!
  const lawn=get('.lawn'),pet=get('.companion'),animal=get('.companion .animal')
  const ball=get('.throw'),brush=get('.comb'),stunt=get('.stunt'),note=get('.play-kit p')
  const fly=get('.butterfly'),family=p.kennel.families[i]
  const arrows=root.querySelectorAll('.pet-name button')
  arrows.forEach((btn,i)=>btn.setAttribute('aria-label',i?'Следующий питомец':'Предыдущий питомец'))
  let perch=0,chases=0
  let here:Point=[50,57],busy=false,skill=Math.max(0,family.trick-1)
  const calm=()=>document.documentElement.classList.contains('calm')
  const update=()=>{
    const n=hearts(p.land.pets[i]),learned=tricks(p,i)
    get('.friendship').innerHTML=Array.from({length:5},(_,k)=>`<span class="${k<n?'':'empty'}">${gem(0)}</span>`).join('')
    get('.friendship').setAttribute('aria-label',t.friend+' '+n+' из 5')
    get('.stunt span').textContent=learned?nursery.tricks[skill%learned]:'Трюк'
    get('.play-kit small').textContent=learned===nursery.tricks.length?'Все трюки изучены':
      `До трюка «${nursery.tricks[learned]}» · ${family.lessons} / ${nursery.training[learned]} занятий`
  }
  update()
  const target=(x:number,y:number):Point=>{
    const r=lawn.getBoundingClientRect()
    return [Math.max(20,Math.min(80,(x-r.x)*100/r.width)),Math.max(25,Math.min(75,(y-r.y)*100/r.height))]
  }
  const point=([x,y]:Point)=>({left:x+'%',top:y+'%'})
  const animate=async(el:HTMLElement,frames:Keyframe[],duration:number)=>{
    if(!calm()&&el.isConnected)await el.animate(frames,{duration,easing:'linear'}).finished.catch(()=>{})
  }
  const move=async(to:Point,fast=false)=>{
    const distance=Math.hypot(to[0]-here[0],(to[1]-here[1])*.9)
    animal.classList.toggle('right',to[0]>here[0])
    animal.classList.add('stride')
    await animate(pet,[point(here),point(to)],Math.max(240,distance*(fast?13:21)))
    Object.assign(pet.style,point(to))
    animal.classList.remove('stride')
    here=to
  }
  const jump=()=>animate(pet,[{translate:'0 0'},{translate:'0 -24%',offset:.38},{translate:'0 -27%',offset:.5},{translate:'0 -24%',offset:.62},{translate:'0 0'}],530)
  const show=(html:string,cls:string)=>{
    const node=document.createElement('span')
    node.className=cls
    node.innerHTML=html
    return node
  }
  const circle=async()=>{
    const [x,y]=here,dx=x<=50?26:-26,dy=y<=50?10:-10
    animal.classList.add('stride')
    for(const half of [0,1]){
      animal.classList.toggle('right',half===0?dx>0:dx<0)
      const steps=Array.from({length:13},(_,k)=>{
        const a=(half+k/12)*Math.PI
        return point([x+dx*(1-Math.cos(a))/2,y+dy*Math.sin(a)])
      })
      await animate(pet,steps,540)
    }
    animal.classList.remove('stride')
  }
  const chase=async()=>{
    const [x,y]=perches[perch]
    note.textContent='За бабочкой!'
    await move([x>50?79:21,Math.min(y+10,73)],true)
    if(!pet.isConnected)return
    cue('whoosh')
    perch=(perch+1)%perches.length
    const [u,v]=perches[perch]
    const arc=Array.from({length:13},(_,k)=>{
      const f=k/12
      return point([x+(u-x)*f,y+(v-y)*f-14*Math.sin(f*Math.PI)])
    })
    await Promise.all([jump(),animate(fly,arc,620)])
    Object.assign(fly.style,point([u,v]))
    chases=(chases+1)%3
    note.textContent='За бабочкой · '+chases+' / 3'
  }
  const play=async(kind:'call'|'play'|'brush'|'pet'|'trick'|'chase',to?:Point)=>{
    if(busy||!pet.isConnected)return
    busy=true
    lawn.setAttribute('aria-busy','true')
    const learned=tricks(p,i)
    if(kind==='call'){
      const mark=show(paw(),'destination')
      Object.assign(mark.style,point(to!))
      lawn.prepend(mark)
      await move(to!)
      mark.remove()
      if(pet.isConnected)petVoice(i)
      note.textContent=feedback[i]
    }else if(kind==='trick'){
      if(!learned)note.textContent='Два занятия откроют первый трюк. Брось игрушку, возьми щётку или догони бабочку трижды.'
      else{
        const k=skill%learned
        note.textContent=nursery.tricks[k]+'!'
        cue('whoosh')
        if(k===0)await animate(get('.companion .torso'),[{rotate:'0deg'},{rotate:'-10deg',scale:'1 .82',offset:.35},{rotate:'-10deg',scale:'1 .82',offset:.8},{rotate:'0deg'}],960)
        if(k===1)await circle()
        if(k===2)await jump()
        skill=(k+1)%learned
        if(pet.isConnected)petVoice(i)
      }
    }else{
      if(kind==='chase'){
        await chase()
      }else if(kind==='play'){
        const origin=here
        const end=to??[here[0]>50?22:78,here[1]>50?30:70]
        const object=show(toy(i),'thrown')
        lawn.append(object)
        note.textContent='Лови!'
        cue('whoosh')
        Object.assign(object.style,point(end))
        const arc=[0,.2,.4,.6,.8,1].map(f=>({
          ...point([18+(end[0]-18)*f,100+(end[1]-100)*f-120*f*(1-f)]),rotate:f*450+'deg',offset:f*.77
        }))
        await animate(object,[...arc,{...point([end[0],end[1]-5]),rotate:'507deg',offset:.88},{...point(end),rotate:'560deg'}],570)
        if(!pet.isConnected)return
        await move(end,true)
        if(!pet.isConnected)return
        cue('pop')
        object.remove()
        const prize=show(toy(i),'carried')
        animal.append(prize)
        await move(origin,true)
        prize.remove()
      }else if(kind==='brush'){
        note.textContent='Чешем за ушком…'
        const comb=show(frame('life',5),'brushing')
        pet.append(comb)
        await animate(comb,[0,1,0,1,0].map(k=>({transform:`translate(${k*72}%,${k*82}%) rotate(${k*24-15}deg)`})),920)
        comb.remove()
      }else{
        await animate(animal,[{rotate:'0deg'},{rotate:'-9deg'},{rotate:'6deg'},{rotate:'0deg'}],360)
      }
      if(!pet.isConnected)return
      if(kind!=='chase'||chases===0){
        const gain=affection(p,i,kind==='chase'?'play':kind,pet,save)
        const reply={play:'Игрушка вернулась!',brush:'Красота!',pet:'Ещё погладь!',chase:'За бабочкой · 3 / 3'}[kind]
        note.textContent=(tricks(p,i)>learned?'Новый трюк «'+nursery.tricks[learned]+'»!':reply)+' '+gain
      }
    }
    if(!pet.isConnected)return
    update()
    busy=false
    lawn.setAttribute('aria-busy','false')
  }
  const call=get('.call')
  call.onclick=e=>play('call',e.detail?target(e.clientX,e.clientY):[50,55])
  touchPet(pet,()=>play('pet'),true)
  fly.onclick=()=>play('chase')
  brush.onclick=()=>play('brush')
  stunt.onclick=()=>play('trick')
  const aim=show(paw(),'destination')
  let dragged=false
  ball.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    dragged=false
    if(!busy)ball.setPointerCapture(e.pointerId)
  }
  ball.onpointermove=e=>{
    if(!ball.hasPointerCapture(e.pointerId))return
    if(e.clientY>=lawn.getBoundingClientRect().bottom)return aim.remove()
    if(!aim.isConnected)lawn.prepend(aim)
    Object.assign(aim.style,point(target(e.clientX,e.clientY)))
  }
  // A touch drag may finish without a click. Suppress the extra click on mouse.
  ball.onpointerup=e=>{
    if(ball.hasPointerCapture(e.pointerId)&&e.clientY<lawn.getBoundingClientRect().bottom){
      dragged=true
      void play('play',target(e.clientX,e.clientY))
    }
    aim.remove()
  }
  ball.onlostpointercapture=()=>aim.remove()
  ball.onclick=e=>{if(!dragged||!e.detail)void play('play')}
}
