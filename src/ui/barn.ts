import { rareAlbum } from './nursery'
import { season } from '../core/seasons'
import { seasons } from '../config/seasons'
import { forgeCards,recipeGuide,materials } from './market'
import { accessories } from '../config/accessories'
import { animalRules, species } from '../config/breeds'
import { rules } from '../config/farm'
import { delivery,orders, recipes, seeds } from '../config/farmGoods'
import { bonding, guestNeeds } from '../config/friendship'
import { ru as t,toolNames } from '../content/ru'
import { hasPet } from '../core/farm'
import { feedItem,breedCount, fairReady, hearts, mood, production, trait } from '../core/pets'
import { growthTime,yieldCount,salePrice,orderRewards,bedCount, capacity, cycles, day, total, exchangeGoods } from '../core/products'
import type { Save } from '../core/save'
import { gem, icon } from './components'
import { frame, go, pad, petArt, portrait, product, time, timer } from './farmArt'

const grid=(s:string)=>`<div class="tilelist">${s}</div>`
const used=(p:Save)=>`<small>${t.barn} · ${total(p)} / ${capacity(p)}</small>`

export function garden(p:Save,now:number) {
  return used(p)+grid(p.land.beds.slice(0,bedCount(p)).map((b,i)=>{
    if(!b) return go('sow-'+i,frame('life',11)+t.plant)
    const amount=yieldCount(p,i,now)
    return go('pick-'+i,product(b.crop)+(amount?t.gather+' ×'+amount:timer(b.end,b.end-b.delay,now)),now<b.end)
  }).join(''))+go('pickall',t.all)+`<small>${t.rows}</small>`
}
export function sow(p:Save,i:number,now:number) {
  const s=season(now)
  return '<small>Посадка бесплатна</small>'+go('season-'+i,product(s.crop)+s.label+' +'+seasons.bonus+' · '+time(growthTime(p,s.crop)),false,'green')+
    grid(seeds.map((_,j)=>go('plant-'+i+'-'+j,product(j)+`<span>${t.product[j]}<br>${time(growthTime(p,j))}</span>`)).join(''))
}
export function storage(p:Save,now:number) {
  const left=delivery.coinLimit-(p.land.soldDay===day(now)?p.land.sales:0)
  return used(p)+`<small>Сегодня можно выручить ещё ${gem(10)} ${left}</small>`+
    grid(p.land.supply.map((n,i)=>{
      const price=salePrice(p,i)
      return n?go('sell-'+i,`<span>${product(i)}${t.product[i]} ×${n}<br>Продать 1 за ${gem(10)}${price}</span>`,price>left):''
    }).join(''))
}
export function kitchen(p:Save) {
  return used(p)+forgeCards(p)+recipes.map(({station,rank,materials:list,output,amount},i)=>{
    const locked=p.farm[station]<rank
    const available=exchangeGoods(p,list,[[output,amount]],false)
    const guide=recipeGuide(p,station,rank,list)||(!available?go('storage','Освободить место в амбаре',false,'wood alternative'):'')
    return `<article><h3>${product(output)}${t.product[output]} ×${amount}</h3>
      <small>${materials(p,list)}</small>${guide}${go('make-'+i,t.make,
        locked||!available,'green')}</article>`
  }).join('')
}
export function ordersPanel(p:Save) {
  if(p.level<=rules.animalWin) return t.petLock
  const {gifts,rare,charge}=orderRewards(p)
  const extras=[...gifts.map(k=>toolNames[k]+' +1'),rare&&t.product[23]+' +1'].filter(Boolean)
  const turn=p.land.turn?'Ход уже отложен · бонусы не складываются':'+'+rules.orderTurn+' ход в следующей партии'
  return `<small>${seasons.steps[p.land.delivered%seasons.chain]} · ${1+p.land.delivered%seasons.chain}/${seasons.chain}. Замена бесплатна.</small>
    <small>${[turn,...extras].join(' · ')}</small>`+p.land.orders.map((id,i)=>{
    const {needs,pay}=orders[id]
    const disabled=!exchangeGoods(p,needs,rare?[[23,1]]:[],false)
    return `<article><h3>${t.customer[i]??['Сове','Ёжику'][i-3]}</h3><small class="ingredients">${materials(p,needs)}</small>
      ${pad(go('give-'+i,'Сдать · +'+pay+gem(10),disabled,'green')+go('replace-'+i,t.fresh))}
      ${go('charge-'+i,'Или '+toolNames[charge]+' +1',disabled,'wood alternative')}</article>`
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
  const item=feedItem(p,i),stock=p.land.supply[item]
  const food=pet.end?ready?go('take-'+i,t.gather+(pet.reward>=0?product(pet.reward):gem(11))+' ×'+(ready+pet.bonus),false,'green'):
    timer(pet.end,pet.end-pet.delay,now):go('feed-'+i,t.feed+product(item)+' −1',!stock,'green')+
      `<small>${t.product[item]} · В наличии ${stock}${stock?'':' · Нужен урожай или корм'}</small>`
  const remaining=pet.end?Math.max(0,Math.ceil((pet.end-now)/pet.delay*5)):0
  const talk=motion==='harvest'?1:motion==='idle'&&!pet.end?0:2
  return `${petArt(p,i,happy<2&&motion==='idle'?'sleep':motion)}<h3>${pet.name||t.names[i]} · ${t.breed[b]}</h3>
    <small>${t.talks[i][talk]} ${t.nature[i]}</small>
    <small>${t.friend} ${'♥'.repeat(heart)} · ${t.mood} ${happy}/5 · ${t.fed} ${remaining}/5</small>
    ${food}${pad(go('petting-'+i,t.petting)+go('clean-'+i,frame('life',5)+t.brush))}
    ${pad(go('fun-'+i,frame('life',6+s.toy)+t.fun)+go('closet-'+i,t.hat))}
    ${pet.request!==day(now)+1?go('want-'+i,t.request+product(s.food)+' −1 · '+gem(10)+'+'+bonding.requestCoins):''}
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
