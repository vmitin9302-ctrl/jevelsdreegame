import { air } from './air'
import { ornaments,specialties } from './seasons'
import { season } from '../core/seasons'
import { effects, milestones, plots, positions, rules, zones, type Effect } from '../config/farm'
import { tools } from '../config/economy'
import { species } from '../config/breeds'
import { keySites } from '../config/buildings'
import { type bonuses, buildingCount, plotInfo, comfort, crews, hasPet, openZone, refund, rushPrice, unlockedDesigns } from '../core/farm'
import { stars,type Save } from '../core/save'
import { ru as t, words, toolNames } from '../content/ru'
import { button, gem, icon, roundButton, wallet } from './components'
import { frame, go, pad, petArt, picture, product, time, timer } from './farmArt'
import { orders } from '../config/farmGoods'
import { day,exchangeGoods } from '../core/products'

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
  if(k==='mix'||k==='hammer'||k==='extra') return `${t.bonus[k]} · ${v===1?t.daily:t.toolCycle+' '+v}`
  return t.bonus[k]+' +'+v+(['percent','discount','growth','yield','speed'].includes(k)?'%':'')
}
export const backdrop=(z:number)=>'./assets/art/'+(z?'place'+(z-1):'meadow')+'.webp'
export function farm(p:Save,now:number,message='',completed:number[]=[],overlay=false) {
  const s=p.land,z=s.zone
  const count=buildingCount(p),next=milestones.find(n=>n>count)
  const areas=plots.flatMap(({zone},i)=>zone===z?[i]:[])
  const guest=s.visit>=0?go('visit',frame('life',s.visit)+t.event):''
  const ticket=p.level>rules.animalWin&&s.orders.some(id=>exchangeGoods(p,orders[id].needs,[],false))
  const beds=s.beds.some(b=>b&&b.end<=now)
  const food=s.pets.some(pet=>pet.end&&pet.end<=now)
  const notice=message&&!overlay?`<span class="toast zone-note" role="status">${message}</span>`:''
  return `<div class="vista" style="filter:${season(now).tone};background-image:url(${backdrop(z)})"></div>${air(z)}
    <header>${roundButton('home',3,t.home)}${wallet(p)}${roundButton('shop',2,words.shop)}</header>
    <div class="zoneTitle">${go('zone-'+((z+zones.length-1)%zones.length),'‹')}${go('regions',`<span>${t.zone[z]}</span>${notice}`)}${go('zone-'+((z+1)%zones.length),'›')}</div>
    <div class="land">${ornaments(p)}${areas.map((i,j)=>{
      const {stage,work,canBuild,cost}=plotInfo(p,i,now)
      const [x,y]=positions[areas.length-2][j]
      const a=species.findIndex(v=>v.site===i)
      const pet=s.pets[a]
      const petIcon=a>=0&&hasPet(p,a)?`<button data-do="yard-pet-${a}" class="critter ${a>6?'roam':''}" aria-label="${t.pet[a]}">
        ${petArt(p,a)}${pet.end&&pet.end<=now?gem(15):pet.request!==day(now)+1?frame('life',15):''}</button>`:''
      const building=work?frame('worksite',1,2,2,'scaffold'):stage?picture(i,stage,s.styles[i]):frame('worksite',0,2,2,'lot')
      const price=cost?gem(10)+cost:t.free
      const sign=t.building[i]+(!work&&stage?' · '+stage+(canBuild?' ↑':''):'')
      const bucket=i===1&&completed.includes(i)?frame('worksite',3,2,2,'bucket'):''
      return `<div class="site ${work?'building-now':stage?'built':'empty'}" style="left:${x}%;top:${y}%">
        <button class="property" data-do="yard-plot-${i}" aria-label="${sign}${work?' · Стройка':!stage?cost?' · '+cost+' монет':' · '+t.free:''}">${building}${bucket}
          ${work?timer(work.end,work.start,now):''}
          <b>${sign}${!work&&!stage?`<span>${price}</span>`:''}</b></button>${petIcon}</div>`
    }).join('')}${Array.from({length:Math.min(7,comfort(p))},(_,i)=>
      `<i class="firefly" style="left:${8+(i*37)%85}%;top:${22+(i*23)%48}%;animation-delay:-${i}s">${frame('life',i%2?10:9)}</i>`).join('')}</div>
    <footer>${guest}
      <div class="dock">${go('beds',product(2)+t.garden+(beds?' !':''))}${go('animals',frame('life',7)+t.pets+(food?' !':''))}${go('storage',product(0)+t.barn)}
        ${go('recipes',product(15)+t.craft)}${go('orders',icon(6)+t.orders+(ticket?' !':''))}${go('book',frame('life',15)+t.album)}</div>
      <div class="shortcuts">${button('prepare',t.play+' · '+p.level)}
      ${go('summary',t.cozy+' '+comfort(p)+(next?' · '+count+'/'+next:''))}</div></footer>
    ${message&&overlay?`<div class="toast" role="status">${message}</div>`:''}`
}
export function regions(p:Save) {
  return zones.map(([need,n],z)=>{
    const open=openZone(p,z)
    const count=stars(p),done=p.level-1
    const required=`${count>=need?'Звёзд хватает':'Звёзды '+count+' из '+need} · Поляны ${Math.min(done,n)} из ${n}`
    return go('zone-'+z,`<span>${t.zone[z]}${open?'':`<small>${required}</small>`}</span>`,!open,'wood area')
  }).join('')
}
export function summary(p:Save) {
  return go('decorate-0','Украсить зону',false,'green')+`<h3>${t.workers} · ${p.land.work.length}/${crews(p)}</h3><p>${bonusLineForFarm(p)}</p>`+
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
  return `${picture(i,rank,p.land.styles[i])}<h3>${t.stage} ${rank}/3 · ${effect(plot.effect,rank)}</h3>
    ${lesson?`<p>${t.help}</p>`:''}${action}${specialties(p,i)}${stage?go('design-'+i+'-'+p.land.styles[i],t.design):''}
    ${a>=0&&hasPet(p,a)?go('pet-'+a,t.pet[a]):''}`
}
export function designs(p:Save,i:number,d:number) {
  const locked=d>=unlockedDesigns(p,i),max=keySites.includes(i)?3:2
  return `<h3>${t.decor[d]}</h3><div class="look ${locked?'shadow':''}">${picture(i,p.farm[i],d)}</div>
    ${pad(go('design-'+i+'-'+(d+max-1)%max,'‹')+go('design-'+i+'-'+(d+1)%max,'›'))}
    ${locked?(d===1?t.look2:t.look3):go('apply-'+i+'-'+d,p.land.styles[i]===d?t.chosen:t.apply,false,'green')}`
}
