import { season,saleBonus } from './seasons'
import { seasons } from '../config/seasons'
import { delivery, orders, plants, recipes, seeds, type Stock } from '../config/farmGoods'
import { rules } from '../config/farm'
import { effectValue, hasFarm } from './farm'
import { tools,type Tool } from '../config/economy'
import { next } from './random'
import type { Save } from './save'

export const day=(now:number)=>Math.floor(now/rules.day)
export const total=(p:Save)=>p.land.supply.reduce((n,v)=>n+v,0)
export const capacity=(p:Save)=>rules.baseSlots+effectValue(p,'storage')
export const bedCount=(p:Save)=>Math.min(rules.plotCount,plants.plainBeds+p.farm[6]*plants.step)
export const cycles=(end:number,delay:number,now:number)=>end && delay && now>=end?
  Math.min(rules.maxCycles,1+Math.floor((now-end)/delay)):0

export function exchangeGoods(p:Save,take:Stock,add:Stock,commit=true) {
  const stock=p.land.supply.slice()
  for (const [i,n] of take) {
    if(!Number.isInteger(n)||n<0||stock[i]===undefined||stock[i]<n) return false
    stock[i]-=n
  }
  for (const [i,n] of add) stock[i]+=n
  if(stock.reduce((a,b)=>a+b,0)>capacity(p)) return false
  if(commit) p.land.supply=stock
  return true
}
export const growthTime=(p:Save,crop:number)=>Math.round(seeds[crop]*rules.ms*(100-effectValue(p,'growth'))/100)
export function plant(p:Save,i:number,crop:number,now:number,seasonal=false) {
  if(seasonal&&crop!==season(now).crop)return false
  if(!hasFarm(p)||i<0||i>=bedCount(p)||p.land.beds[i]!==null||!seeds[crop]) return false
  const delay=growthTime(p,crop)
  p.land.seed=next(p.land.seed)
  p.land.beds[i]={crop,seasonal,end:now+delay,delay,roll:p.land.seed%100}
  return true
}
export function yieldCount(p:Save,i:number,now:number) {
  const b=p.land.beds[i]
  if(!b) return 0
  const count=cycles(b.end,b.delay,now)
  const double=b.roll<Math.min(plants.doubleCap,effectValue(p,'yield'))
  return (plants.amount+(b.seasonal?seasons.bonus:0))*count*(double?2:1)
}
export function pick(p:Save,i:number,now:number) {
  const b=p.land.beds[i],amount=yieldCount(p,i,now)
  if(!b||!amount||!exchangeGoods(p,[],[[b.crop,amount]]))return false
  p.land.beds[i]=null
  p.land.harvests++
  return true
}
export function craft(p:Save,index:number) {
  const r=recipes[index]
  return !!r && p.farm[r.station]>=r.rank && exchangeGoods(p,r.materials,[[r.output,r.amount]])
}
export const salePrice=(p:Save,i:number)=>i>=15?rules.premiumSale+saleBonus(p,i):rules.sale
export function sell(p:Save,i:number,now:number) {
  const s=p.land, today=day(now)
  if(s.soldDay!==today){ s.sales=0; s.soldDay=today }
  const price=salePrice(p,i)
  if(s.sales+price>delivery.coinLimit||!exchangeGoods(p,[[i,1]],[])) return false
  s.sales+=price
  p.coins+=price
  return true
}
function replace(p:Save,slot:number) {
  const s=p.land
  const choices=orders.flatMap(({station,rank},i)=>
    s.orders.includes(i)||station!==undefined&&p.farm[station]<(rank??1)?[]:[i])
  if(!choices.length) return
  s.seed=next(s.seed)
  s.orders[slot]=choices[s.seed%choices.length]
}
export function orderRewards(p:Save) {
  const n=p.land.delivered+1
  const gifts:Tool[]=[]
  if(n%seasons.chain===0)gifts.push(tools[1])
  if(n%delivery.toolEvery===0)gifts.push(tools[(n/delivery.toolEvery-1)%tools.length])
  return {gifts,charge:tools[(n-1)%tools.length],rare:n%delivery.rareEvery===0}
}
export function deliver(p:Save,slot:number,refresh=false,charge=false) {
  const s=p.land, order=orders[s.orders[slot]]
  if(!order||p.level<=rules.animalWin) return false
  if(!refresh) {
    const rewards=orderRewards(p)
    if(!exchangeGoods(p,order.needs,rewards.rare?[[23,1]]:[])) return false
    if(charge)p.inventory[rewards.charge]++
    else p.coins+=order.pay
    for(const k of rewards.gifts)p.inventory[k]++
    s.delivered++
    s.turn=rules.orderTurn
  }
  replace(p,slot)
  return true
}
