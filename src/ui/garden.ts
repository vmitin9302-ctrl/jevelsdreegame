import { rules } from '../config/farm'
import { plants,seeds } from '../config/farmGoods'
import { seasons } from '../config/seasons'
import { ru as t } from '../content/ru'
import { harvestPlan } from '../core/harvest'
import { bedCount,capacity,growthTime,total } from '../core/products'
import type { Save } from '../core/save'
import { season } from '../core/seasons'
import { roundButton } from './components'
import { frame,go,product,time } from './farmArt'

export const bedArt=(n:number)=>frame('seedbeds',n,3,3,'bed-art')

function garden(p:Save,now:number){
  const {rows,free,amount,waiting}=harvestPlan(p,now)
  const full=rows.length===rules.plotCount
  const plots=rows.map(({i,bed,stage,amount})=>{
    const ready=amount>0
    const sprite=!bed?0:ready?bed.crop+2:stage-1
    const remaining=bed?time(bed.end-now):''
    const blocked=amount>free
    const id=bed?'pick':'sow'
    const reward=ready?`<span class="crop-count">×${amount}</span>`:''
    const crop=bed?t.product[bed.crop]:''
    const label=blocked?'Нужно мест · '+amount:ready?t.gather:bed?
      `<span class="countdown" data-until="${bed.end}">${remaining}</span>`:t.plant
    const detail=bed?`<span class="crop-name">${product(bed.crop)}${crop}</span>`:''
    return `<button data-do="yard-${id}-${i}" class="plot phase-${stage}" ${bed&&(!ready||blocked)?'disabled':''}>
      <span class="sr">Грядка ${i+1}. ${ready?crop:''}</span>${bedArt(sprite)}${detail}${reward}
      <span class="plot-sign ${blocked?'blocked':ready?'ripe':''}">${label}</span></button>`
  }).join('')
  const help=waiting?'Свободно мест · '+free+'. На грядках останется '+waiting+'.':
    amount?'Можно собрать урожай и сразу посадить те же культуры.':
    rows.some(r=>r.bed)?'Через два цикла на грядке будет двойной урожай.':'Выбери грядку для посадки. Семена бесплатны.'
  const actions=amount?
    go('pickall',(waiting?'Собрать':'Собрать всё')+' · '+amount,false,'green')+
    go('resow','Собрать и посадить снова',false,'plum'):
    waiting?go('barnspace','Освободить место',false,'green'):
    !full?go('plot-6','Ещё грядки · +'+Math.min(plants.step,rules.plotCount-rows.length)):''
  return `<div class="plantation rows-${rows.length/2}">${plots}</div>
    <div class="crop-actions"><small>${help}</small>${actions}</div>`
}

function sow(p:Save,i:number,now:number,all:boolean){
  const s=season(now)
  const free=p.land.beds.slice(0,bedCount(p)).filter(b=>!b).length
  const picker=free>1?go((all?'sow-':'sowall-')+i,all?'Сажать только здесь':'Засеять все свободные · '+free,false,'plum'):''
  const option=(crop:number,bonus=false)=>{
    const id=bonus?'season':'plant'
    const key=(all?id+'all':id)+'-'+i+(bonus?'':'-'+crop)
    const amount=(plants.amount+(bonus?seasons.bonus:0))*(all?free:1)
    const label=bonus?s.label:t.product[crop]
    return go(key,`${product(crop)}<span>${label}<br>${time(growthTime(p,crop))} · ×${amount}</span>`,false,bonus?'green':'wood')
  }
  return `<div class="sow-card"><h3>${all?'Свободные грядки · '+free:'Грядка '+(i+1)}</h3>
    <small>${s.name} · ${s.label} даёт +${seasons.bonus} за цикл</small>
    <div class="tilelist">${option(s.crop,true)}${seeds.map((_,j)=>option(j)).join('')}</div>
    ${picker}${go('beds','К грядкам')}</div>`
}

// Capture positions before changing the layout. The game state never waits for animation.
export function sendToBarn(root:HTMLElement,before:Save['land']['beds'],p:Save){
  if(document.documentElement.matches('.calm,.light-fx'))return
  const scene=root.querySelector('.garden-page')
  const target=scene?.querySelector('.barn-space')?.getBoundingClientRect()
  if(!scene||!target)return
  const area=scene.getBoundingClientRect()
  before.forEach((bed,i)=>{
    if(!bed||bed===p.land.beds[i])return
    const plot=scene.querySelector(`[data-do="yard-pick-${i}"] .bed-art`)?.getBoundingClientRect()
    if(!plot)return
    const item=document.createElement('span')
    item.className='crop-flight'
    item.innerHTML=product(bed.crop)
    scene.append(item)
    const x=plot.x+plot.width/2,y=plot.y+plot.height/2
    const dx=target.x+target.width/2-x,dy=target.y+target.height/2-y
    item.style.left=x-area.x+'px'
    item.style.top=y-area.y+'px'
    item.animate([
      {transform:'scale(.4)'},
      {transform:`translate(${dx*.3-plot.width*.15}px,${dy*.56}px) scale(1.2) rotate(-13deg)`,offset:.42},
      {transform:`translate(${dx}px,${dy}px) scale(.32)`}
    ],{duration:520+i*32,easing:'ease-in-out'}).onfinish=()=>item.remove()
  })
}

export function planting(p:Save,now:number,name:string,i:number){
  const field=name==='beds'
  return `<header>${roundButton('yard-map',3,t.close)}
    <h2>${field?t.garden:t.plant}</h2>
    <button class="barn-space" data-do="yard-barnspace">${t.barn}<b>${total(p)} / ${capacity(p)}</b></button></header>
    ${field?garden(p,now):sow(p,i,now,name==='sowall')}`
}
