import { tricks } from './nursery'
import { season } from './seasons'
import { accessories } from '../config/accessories'
import { species, animalRules as a, traits } from '../config/breeds'
import { rules } from '../config/farm'
import { bonding as f, guestNeeds } from '../config/friendship'
import { comfort, hasPet } from './farm'
import type { Pet } from './homestead'
import { cycles, day, exchangeGoods } from './products'
import { countTask } from './tasks'
import { next } from './random'
import type { Save } from './save'

export const hearts=(pet:Pet)=>Math.min(f.max,1+Math.floor(pet.love/f.perHeart))
export const trait=(p:Save,i:number)=>traits[species[i].first+p.land.pets[i].breed]
export const breedCount=(p:Save,i:number)=>!hasPet(p,i)?0:
  Math.min(species[i].count,p.farm[species[i].site]+(p.land.delivered>=f.otherBreedOrders?1:0))
export function switchBreed(p:Save,i:number,b:number) {
  if(b<0||b>=breedCount(p,i)) return false
  p.land.pets[i].breed=b
  return true
}
export function mood(p:Save,i:number,now:number) {
  const pet=p.land.pets[i]
  const quiet=pet.attention && day(now)-day(pet.attention)>f.cleanDays
  return Math.min(f.max,(quiet?1:pet.mood)+(comfort(p)>=rules.decorCap?a.extraMood:0))
}
export function dress(p:Save,i:number,index:number) {
  const pet=p.land.pets[i], acc=accessories[index]
  if(!acc||!hasPet(p,i)||!p.shop.owned.includes(6+index)&&!(acc.hearts?hearts(pet)>=acc.hearts:p.land.prize)) return false
  pet.outfit[acc.slot]=pet.outfit[acc.slot]===index?-1:index
  return true
}
export function care(p:Save,i:number,kind:'pet'|'brush'|'play'|'request',now:number) {
  if(!hasPet(p,i)) return false
  const pet=p.land.pets[i], s=species[i], today=day(now)
  if(kind==='request'){
    if(pet.request===today+1||!exchangeGoods(p,[[s.food,1]],[])) return false
    p.coins+=f.requestCoins
    pet.request=today+1
  }
  if(kind==='brush') pet.cleaned=now
  if(kind==='play'||kind==='brush')p.kennel.families[i].lessons++
  pet.attention=now
  pet.mood=Math.min(f.max,pet.mood+f.care)
  pet.love+=f[kind]*(trait(p,i)==='care' && kind==='brush'?a.care:1)
  if(i===a.cat&&p.land.gifted!==today && pet.love>=a.treatEvery) {
    p.land.gifted=today
    p.coins+=f.gift
  }
  return true
}
export function production(p:Save,i:number,now:number) {
  const pet=p.land.pets[i], s=species[i], t=trait(p,i)
  const happy=mood(p,i,now)>=a.happy
  const rate=Math.min(a.cap,(t==='fast'?a.fast:0)+(hearts(pet)-1)*a.love)
  const double=Math.min(a.cap,(happy?a.twin:0)+(t==='twin'?a.twin:0)+hearts(pet))
  return {delay:Math.round(s.seconds*rules.ms*(100-rate)/100),double,gold:happy?a.gold:0}
}
export function feedItem(p:Save,i:number){
  const {food}=species[i]
  return p.land.supply[food]?food:a.feed
}
export function feed(p:Save,i:number,now:number) {
  if(!hasPet(p,i)) return false
  const s=species[i], pet=p.land.pets[i]
  if(pet.end) return false
  const food=feedItem(p,i)
  if(!exchangeGoods(p,[[food,1]],[])) return false
  p.kennel.families[i].ready=0
  countTask(p,'feed')
  pet.love+=f.care
  pet.attention=now
  pet.mood=Math.min(f.max,pet.mood+1)
  const stats=production(p,i,now)
  pet.end=now+stats.delay
  pet.delay=stats.delay
  const seed=p.land.seed=next(p.land.seed)
  pet.roll=seed%a.chance
  const moon=trait(p,i)==='moon' && pet.roll<a.moon
  const normal=i===a.duck && seed%2?a.egg:s.product
  pet.reward=s.product<0?-1:moon?a.royal:pet.roll<stats.gold?a.golden:normal
  pet.bonus=Number(next(seed)%a.chance<stats.double)
  return true
}
export function milk(p:Save,i:number,now:number) {
  const pet=p.land.pets[i]
  const units=cycles(pet.end,pet.delay,now)
  if(!units||!hasPet(p,i)) return false
  if(pet.reward>=0 && !exchangeGoods(p,[],[[pet.reward,units+pet.bonus]])) return false
  if(pet.reward<0) pet.love+=units
  pet.end=pet.delay=pet.bonus=0
  pet.mood=Math.max(1,pet.mood-1)
  p.land.harvests++
  return true
}
export function visit(p:Save,now:number) {
  const s=p.land,today=day(now)
  if(p.level<=rules.animalWin||s.visit>=0||s.guestDay===today||comfort(p)<f.guestMin) return false
  const roll=next(today+p.level)
  if(roll%100>f.guestChance+comfort(p)*f.guestScale && (today+p.level)%3) return false
  s.visit=roll%2?season(now).guest:(roll+(new Date(now).getHours()>=f.guestHour?1:0))%guestNeeds.length
  s.guestDay=today
  return true
}
export function greet(p:Save) {
  const s=p.land, v=s.visit
  if(v<0||!exchangeGoods(p,[[guestNeeds[v],1]],[])) return false
  if(!s.guests.includes(v)) s.guests.push(v)
  s.visit=-1
  p.coins+=f.guestCoin
  return true
}
export const fairReady=(p:Save,now:number)=>p.level>f.fairUnlock &&
  (p.land.fairDay<0||day(now)-p.land.fairDay>=f.fairDays)
export function show(p:Save,i:number,now:number) {
  if(!fairReady(p,now)||!hasPet(p,i)) return 0
  const pet=p.land.pets[i]
  const score=tricks(p,i)+hearts(pet)+pet.outfit.filter(v=>v>=0).length+Number(now-pet.cleaned<rules.day*f.cleanDays)
  p.land.fairDay=day(now)
  p.land.prize=true
  const coins=f.fairCoin+score*f.fairUnit
  p.coins+=coins
  return coins
}
