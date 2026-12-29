import { rareAlbum } from './nursery'
import { season } from '../core/seasons'
import { seasons } from '../config/seasons'
import { forgeCards } from './market'
import { accessories } from '../config/accessories'
import { animalRules, species } from '../config/breeds'
import { rules } from '../config/farm'
import { orders, recipes, seeds, type Stock } from '../config/farmGoods'
import { bonding, guestNeeds } from '../config/friendship'
import { ru as t } from '../content/ru'
import { hasPet } from '../core/farm'
import { breedCount, fairReady, hearts, mood, production, trait } from '../core/pets'
import { bedCount, capacity, cycles, day, total, exchangeGoods } from '../core/products'
import type { Save } from '../core/save'
import { gem, icon } from './components'
import { frame, go, pad, petArt, portrait, product, time, timer } from './farmArt'

const grid=(s:string)=>`<div class="tilelist">${s}</div>`
const used=(p:Save)=>`<small>${t.barn} · ${total(p)} / ${capacity(p)}</small>`
const materials=(p:Save,list:Stock)=>list.map(([i,n])=>
  `<span class="${p.land.supply[i]<n?'missing':''}">${product(i)}${t.product[i]} ${p.land.supply[i]}/${n}</span>`).join(' ')

export function garden(p:Save,now:number) {
  return used(p)+grid(p.land.beds.slice(0,bedCount(p)).map((b,i)=>{
    if(!b) return go('sow-'+i,frame('life',11)+t.plant)
    return go('pick-'+i,product(b.crop)+(cycles(b.end,b.delay,now)?t.gather:timer(b.end,b.end-b.delay,now)),now<b.end)
  }).join(''))+go('pickall',t.all)+`<small>${t.rows}</small>`
}
export function sow(i:number,now:number) {
  const s=season(now)
  return go('season-'+i,product(s.crop)+s.name+' · '+s.label+' +1',false,'green')+grid(seeds.map((sec,j)=>go('plant-'+i+'-'+j,product(j)+`<span>${t.product[j]}<br>${time(sec*rules.ms)}</span>`)).join(''))
}
export function storage(p:Save) {
  return used(p)+`<small>${t.sell} · ${gem(10)}${rules.sale} / ${rules.premiumSale}</small>`+
    grid(p.land.supply.map((n,i)=>n?go('sell-'+i,product(i)+t.product[i]+' ×'+n):'').join(''))
}
export function kitchen(p:Save) {
  return used(p)+forgeCards(p)+recipes.map(({station,rank,materials:list,output,amount},i)=>{
    const locked=p.farm[station]<rank
    return `<article><h3>${product(output)}${t.product[output]} ×${amount}</h3>
      <small>${materials(p,list)}</small>${go('make-'+i,locked?t.building[station]+' · '+rank:t.make,
        locked||!exchangeGoods(p,list,[[output,amount]],false),'green')}</article>`
  }).join('')
}
export function ordersPanel(p:Save) {
  if(p.level<=rules.animalWin) return t.petLock
  return `<small>${seasons.steps[p.land.delivered%3]} · ${1+p.land.delivered%3}/3. В конце цепочки — Перетасовка.</small><small>${t.bonusOrder}</small>`+p.land.orders.map((id,i)=>{
    const {needs,pay}=orders[id]
    return `<article><h3>${t.customer[i]??['Сове','Ёжику'][i-3]}</h3><small>${materials(p,needs)}</small>
      ${pad(go('give-'+i,t.fulfill+gem(10)+pay,!exchangeGoods(p,needs,[],false),'green')+go('replace-'+i,t.fresh))}${go('charge-'+i,'Взять заряд вместо монет',!exchangeGoods(p,needs,[],false))}</article>`
  }).join('')
}
export function stable(p:Save,now:number) {
  if(p.level<=rules.animalWin) return t.petLock
  return pad(go('feedall',t.mass)+go('takeall',t.all))+
    grid(species.map((s,i)=>{
      const pet=p.land.pets[i]
      return hasPet(p,i)?go('pet-'+i,portrait(s.first+pet.breed)+(pet.name||t.names[i])):
        go('plot-'+s.site,icon(7)+t.building[s.site])
    }).join(''))+go('fair',t.feast)+`<small>${fairReady(p,now)?t.fairNote:t.fairWait}</small>`
}
export function friend(p:Save,i:number,now:number,motion:string) {
  const pet=p.land.pets[i],s=species[i],b=s.first+pet.breed
  const happy=mood(p,i,now),heart=hearts(pet),stats=production(p,i,now)
  const ready=cycles(pet.end,pet.delay,now)
  const food=pet.end?ready?go('take-'+i,t.gather+(pet.reward>=0?product(pet.reward):gem(11))+' ×'+(ready+pet.bonus),false,'green'):
    timer(pet.end,pet.end-pet.delay,now):go('feed-'+i,t.feed+product(s.food)+' '+p.land.supply[s.food],false,'green')
  const remaining=pet.end?Math.max(0,Math.ceil((pet.end-now)/pet.delay*5)):0
  const talk=motion==='harvest'?1:motion==='idle'&&!pet.end?0:2
  return `${petArt(p,i,happy<2&&motion==='idle'?'sleep':motion)}<h3>${pet.name||t.names[i]} · ${t.breed[b]}</h3>
    <small>${t.talks[i][talk]} ${t.nature[i]}</small>
    <small>${t.friend} ${'♥'.repeat(heart)} · ${t.mood} ${happy}/5 · ${t.fed} ${remaining}/5</small>
    ${food}${pad(go('petting-'+i,t.petting)+go('clean-'+i,frame('life',5)+t.brush))}
    ${pad(go('fun-'+i,frame('life',6+s.toy)+t.fun)+go('closet-'+i,t.hat))}
    ${pet.request!==day(now)+1?go('want-'+i,t.request+product(s.food)+gem(10)+'+'+bonding.requestCoins):''}
    ${go('family-'+i,'Питомник и трюки')}
    ${go('breed-'+i,t.choice+' · '+t.name)}
    <small>${t.affection} ${t.product[s.food]} · ${t.toy[s.toy]} · ${t.trait[trait(p,i)]}</small>
    <small>${s.product>=0?t.product[s.product]+' · '+t.pair+' '+stats.double+'% · '+t.gold+' '+stats.gold+'%':i===animalRules.horse?t.stable:t.friend+' +1'} · ${time(stats.delay)}</small>`
}
export function family(p:Save,i:number) {
  const pet=p.land.pets[i], s=species[i]
  const choices=Array.from({length:s.count},(_,b)=>go('breedset-'+i+'-'+b,
    portrait(s.first+b)+t.breed[s.first+b]+(pet.breed===b?' ✓':''),b>=breedCount(p,i))).join('')
  return `<input aria-label="${t.name}" id="nickname" maxlength="${animalRules.nameLength}" value="${pet.name||t.names[i]}">
    ${go('rename-'+i,t.save)}${choices}<small>${t.unlocks}</small>${go('pet-'+i,t.back)}`
}
export function closet(p:Save,i:number) {
  const pet=p.land.pets[i]
  return petArt(p,i)+grid(accessories.map(acc=>{
    const locked=!p.shop.owned.includes(6+acc.id)&&(acc.hearts?acc.hearts>hearts(pet):!p.land.prize)
    return go('wear-'+i+'-'+acc.id,frame('pantry',acc.frame)+t.accessory[acc.id]+(locked?acc.hearts?' ♥'+acc.hearts:' ★':
      pet.outfit.includes(acc.id)?' ✓':''),locked)
  }).join(''))+go('pet-'+i,t.back)
}
export function book(p:Save) {
  const breeds=species.flatMap((s,i)=>Array.from({length:breedCount(p,i)},(_,n)=>s.first+n))
  const outfits=accessories.filter(a=>p.shop.owned.includes(6+a.id)||(a.hearts?p.land.pets.some(pet=>hearts(pet)>=a.hearts):p.land.prize))
  const part=(name:string,n:number,all:number,body:string)=>`<h3>${name} · ${n}/${all}</h3><div class="album">${body}</div>`
  return part('Редкие окраски',p.kennel.families.filter(f=>f.found).length,3,rareAlbum(p))+part(t.choice,breeds.length,t.breed.length,breeds.map(i=>portrait(i)+t.breed[i]).join(' '))+
    part(t.hat,outfits.length,accessories.length,outfits.map(a=>frame('pantry',a.frame)+t.accessory[a.id]).join(' '))+
    part(t.event,p.land.guests.length,t.guest.length,p.land.guests.map(v=>frame('life',v)+t.guest[v]).join(' '))+
    part(t.design,p.land.designs.length,54,p.land.designs.map(key=>{
      const [i,d]=key.split('-').map(Number)
      return t.building[i]+' · '+t.decor[d]
    }).join('<br>'))
}
export function exhibit(p:Save,now:number) {
  return !fairReady(p,now)?t.fairWait:t.fairNote+species.map((s,i)=>hasPet(p,i)?pad(
    go('closet-'+i,portrait(s.first+p.land.pets[i].breed)+t.hat)+go('show-'+i,t.show)):'').join('')
}
export function visitor(p:Save) {
  const v=p.land.visit
  return v<0?t.got:frame('life',v)+t.guest[v]+go('greet',t.meet+product(guestNeeds[v])+gem(10)+'+'+bonding.guestCoin)
}
