import { trails } from '../core/stroll'
import { air } from './air'
import { landscaper,ornaments,specialties } from './seasons'
import { season } from '../core/seasons'
import { effects, milestones, plots, positions, rules, zones, type Effect } from '../config/farm'
import { tools } from '../config/economy'
import { species } from '../config/breeds'
import { keySites } from '../config/buildings'
import { type bonuses, buildingCount, plotInfo, comfort, crews, hasPet, openZone, refund, rushPrice, unlockedDesigns } from '../core/farm'
import { stars,type Save } from '../core/save'
import { ru as t, words, toolNames } from '../content/ru'
import { button, gem, icon, roundButton, wallet } from './components'
import { frame, go, pad, petArt, portrait, picture, product, time, timer } from './farmArt'
import { orders,plants } from '../config/farmGoods'
import { bedCount,capacity,day,exchangeGoods,orderRewards,total } from '../core/products'

export function bonusLine(b:ReturnType<typeof bonuses>,order=0) {
  return [
    b.turns&&t.bonus.turns+' +'+b.turns,
    b.turns>order&&'Колодец +'+(b.turns-order),order&&'Заказ +'+order,
    b.percent && t.bonus.percent+' +'+b.percent+'%',
    b.flat && t.bonus.flat+' +'+b.flat,b.first && t.bonus.first+' +'+b.first,
    ...tools.map(k=>b[k] && toolNames[k]+' +'+b[k])
  ].filter(Boolean).join(' · ')
}
function effect(k:Effect,rank:number) {
  const v=effects[k][rank-1]
  if(k==='mix'||k==='hammer'||k==='extra') return `${t.bonus[k]} · ${v===1?t.daily:t.toolCycle+' '+v+' поляны'}`
  return t.bonus[k]+' +'+v+(['percent','discount','growth','yield','speed'].includes(k)?'%':'')
}
export const backdrop=(z:number)=>'./assets/art/'+(z?'place'+(z-1):'meadow')+'.webp'
const grounds=(rank:number,work=false)=>frame('homestead',work?3:rank-1,2,2,'grounds')

function shortcuts(p:Save,now:number){
  const s=p.land
  const ready=(ends:number[])=>{
    const count=ends.filter(end=>end>0&&end<=now).length
    const first=Math.min(...ends.filter(end=>end>now))
    if(count)return count
    return isFinite(first)?`<span data-until="${first}">${time(first-now)}</span>`:''
  }
  const beds=ready(s.beds.slice(0,bedCount(p)).map(b=>b?.end??0))
  const food=ready(s.pets.map((v,i)=>hasPet(p,i)?v.end:0))
  const rare=orderRewards(p).rare
  const tickets=p.level>rules.animalWin?s.orders.filter(id=>exchangeGoods(p,orders[id].needs,rare?[[23,1]]:[],false)).length:0
  const link=(id:string,art:string,label:string,status:string|number='')=>{
    const ready=typeof status==='number'&&status>0
    const note=ready?t.ready+' · '+status:status
    return go(id,art+`<span>${label}${note?`<small>${note}</small>`:''}</span>`,false,ready?'green':'wood')
  }
  return `<div class="dock">
    ${link('beds',product(2),t.garden,beds)}
    ${link('animals',portrait(s.pets[0].breed),t.pets,food)}
    ${link('storage',frame('worksite',2,2,2),t.barn,total(p)+' / '+capacity(p))}
    ${link('recipes',product(15),t.craft)}
    ${link('orders',icon(6),t.orders,tickets)}
    ${link('book',frame('life',15),t.album)}</div>`
}

export function farm(p:Save,now:number,message='',completed:number[]=[],overlay=false,edit?:{slot:number;undo:boolean}) {
  const s=p.land,z=s.zone
  const count=buildingCount(p),next=milestones.find(n=>n>count)
  const areas=plots.flatMap(({zone},i)=>zone===z?[i]:[])
  const walkers=species.map(({site},a)=>{
    if(plots[site].zone!==z||!hasPet(p,a))return ''
    const pet=s.pets[a],[x,y]=trails[a][0]
    const marker=pet.end&&pet.end<=now?gem(15):!pet.end&&pet.request!==day(now)+1?product(species[a].food):''
    return `<button data-do="yard-pet-${a}" class="critter" aria-label="${pet.name||t.names[a]} · ${t.pet[a]}"
      ${edit?'inert':overlay?'':'data-route'} style="transform:translate(${x}cqw,${y}cqh)">${petArt(p,a)}${marker}</button>`
  }).join('')
  const guest=s.visit>=0?go('visit',frame('life',s.visit)+'<span>'+t.event+'</span>'):''
  const title=edit?
    roundButton('yard-map',3,t.close)+`<h2>${season(now).name} · Украшения</h2><b>${t.cozy} ${comfort(p)}</b>`:
    roundButton('home',3,t.home)+wallet(p)+roundButton('shop',2,words.shop)
  const notice=message&&!overlay?`<span class="toast zone-note" role="status">${message}</span>`:''
  return `<div class="vista" style="filter:${season(now).tone};background-image:url(${backdrop(z)})"></div>${air(z)}
    <header>${title}</header>
    <div class="zoneTitle">${go('zone-'+((z+zones.length-1)%zones.length),'‹')}${go('regions',`<span>${t.zone[z]}</span>${notice}`)}${go('zone-'+((z+1)%zones.length),'›')}</div>
    <div class="land sites-${areas.length}">${ornaments(p,edit?.slot)}${areas.map((i,j)=>{
      const {stage,work,canBuild,cost}=plotInfo(p,i,now)
      const [x,y]=positions[areas.length-2][j]
      const ground=stage||work?grounds(stage,!!work):''
      const building=work?frame('worksite',1,2,2,'scaffold'):stage?picture(i,stage,s.styles[i]):frame('worksite',0,2,2,'lot')
      const price=cost?gem(10)+cost:t.free
      const sign=t.building[i]+(!work&&stage?' · '+stage+(canBuild?' ↑':''):'')
      const bucket=i===1&&completed.includes(i)?frame('worksite',3,2,2,'bucket'):''
      return `<div ${edit?'inert':''} class="site ${work?'building-now':stage?'built':'empty'}" style="left:${x}%;top:${y}%">
        <button class="property" data-do="yard-plot-${i}" aria-label="${sign}${work?' · Стройка':!stage?cost?' · '+cost+' монет':' · '+t.free:''}">${ground}${building}${bucket}
          ${work?timer(work.end,work.start,now):''}
          <b>${sign.replace('Кухня-коптильня','Кухня')}${!work&&!stage?`<span>${price}</span>`:''}</b></button></div>`
    }).join('')}${walkers}${Array.from({length:Math.min(7,comfort(p))},(_,i)=>
      `<i class="firefly" style="left:${8+(i*37)%85}%;top:${22+(i*23)%48}%;animation-delay:-${i}s">${frame('life',i%2?10:9)}</i>`).join('')}</div>
    ${edit?landscaper(p,now,edit.slot,edit.undo):`<footer>${guest}
      ${shortcuts(p,now)}
      <div class="shortcuts">${button('prepare',t.play+' · '+p.level)}
      ${go('summary',t.cozy+' '+comfort(p)+(next?' · '+count+'/'+next:''))}</div></footer>`}
    ${message&&overlay?`<div class="toast" role="status">${message}</div>`:''}`
}
export function regions(p:Save) {
  return zones.map(([need,n],z)=>{
    const open=openZone(p,z)
    const count=stars(p),done=p.level-1
    const required=`${count>=need?'Звёзд хватает':'Звёзды '+count+' из '+need} · Поляны ${Math.min(done,n)} из ${n}`
    const current=z===p.land.zone
    const sites=plots.flatMap((plot,i)=>plot.zone===z?[p.farm[i]]:[])
    const info=open?(current?'Вы здесь · ':'')+'Построено '+sites.filter(Boolean).length+' из '+sites.length:required
    const landmark=[0,6,2,7,9,4,11][z]
    const image=`<i class="landscape" style="background-image:url(${backdrop(z)})">${picture(landmark,2,0)}</i>`
    return go('zone-'+z,`${image}<span>${t.zone[z]}<small>${info}</small></span>`,!open,(current?'green':'wood')+' area')
  }).join('')
}
export function summary(p:Save) {
  return go('decorate-0','Украсить зону',false,'green')+`<small>Выбери место и предмет. Каждое украшение даёт +1 к уюту. Можно переставлять бесплатно.</small><h3>${t.workers} · ${p.land.work.length}/${crews(p)}</h3><p>${bonusLineForFarm(p)}</p>`+
    plots.map(({effect:k},i)=>p.farm[i]?`<small>${t.building[i]} · ${effect(k,p.farm[i])}</small>`:'').join('')
}
const bonusLineForFarm=(p:Save)=>p.land.turn?t.boost:t.help
export function detail(p:Save,i:number,now:number) {
  const {stage,plot,cost,canBuild,work,full,delay,lesson}=plotInfo(p,i,now)
  const rank=full?stage:stage+1
  const a=species.findIndex(v=>v.site===i)
  const label=stage?t.improve:t.build
  const action=work?
    timer(work.end,work.start,now)+go('rush-'+i,t.rush+gem(10)+rushPrice(work,now),p.coins<rushPrice(work,now),'green')+
    go('cancel-'+i,t.cancel+' +'+refund(work)):
    full?t.max:`<small>${time(delay)} · ${t.workers} ${p.land.work.length}/${crews(p)}</small>`+
    go('build-'+i,label+' '+(lesson?t.free:gem(10)+cost),!canBuild,'green')
  const before=i===6?bedCount(p):i===3?capacity(p):0
  const after=i===6?Math.min(rules.plotCount,before+plants.step):rules.baseSlots+effects.storage[rank-1]
  const places=before?`<strong>${i===6?t.building[6]:t.barn} · ${before}${after>before?' → '+after:''}</strong>`:''
  const need=work||full||canBuild?'':cost>p.coins?'Не хватает '+(cost-p.coins)+' монет':'Все бригады заняты'
  const look=(n:number)=>`<div class="look">${grounds(n)}${picture(i,n,p.land.styles[i])}</div>`
  const pair=stage&&!full?look(stage)+'<b>→</b>':''
  return `<div class="facade">${pair}${look(rank)}</div>
    <h3>${t.stage} ${rank}/3 · ${effect(plot.effect,rank)}</h3>${places}
    ${need?`<small class="missing">${need}</small>`:''}${i===6?go('backbeds','К посевам'):''}
    ${lesson?`<p>${t.help}</p>`:''}${action}${specialties(p,i)}${stage?go('design-'+i+'-'+p.land.styles[i],t.design):''}
    ${a>=0&&hasPet(p,a)?go('pet-'+a,t.pet[a]):''}`
}
export function designs(p:Save,i:number,d:number) {
  const locked=d>=unlockedDesigns(p,i),max=keySites.includes(i)?3:2
  return `<h3>${t.decor[d]}</h3><div class="look ${locked?'shadow':''}">${picture(i,p.farm[i],d)}</div>
    ${pad(go('design-'+i+'-'+(d+max-1)%max,'‹')+go('design-'+i+'-'+(d+1)%max,'›'))}
    ${locked?(d===1?t.look2:t.look3):go('apply-'+i+'-'+d,p.land.styles[i]===d?t.chosen:t.apply,false,'green')}`
}
