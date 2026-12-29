import { season,saleBonus } from './seasons'
import { seasons } from '../config/seasons'
import { delivery, orders, plants, recipes, seeds, type Stock } from '../config/farmGoods'
import { rules } from '../config/farm'
import { effectValue, hasFarm } from './farm'
import { tools } from '../config/economy'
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
export function plant(p:Save,i:number,crop:number,now:number,seasonal=false) {
  if(seasonal&&crop!==season(now).crop)return false
  if(!hasFarm(p)||i<0||i>=bedCount(p)||p.land.beds[i]!==null||!seeds[crop]) return false
  const delay=Math.round(seeds[crop]*rules.ms*(100-effectValue(p,'growth'))/100)
  p.land.seed=next(p.land.seed)
  p.land.beds[i]={crop,seasonal,end:now+delay,delay,roll:p.land.seed%100}
  return true
}
export function pick(p:Save,i:number,now:number) {
  const b=p.land.beds[i]
  if(!b) return false
  const count=cycles(b.end,b.delay,now)
  const double=b.roll<Math.min(plants.doubleCap,effectValue(p,'yield'))
  if(!count || !exchangeGoods(p,[],[[b.crop,(plants.amount+(b.seasonal?seasons.bonus:0))*count*(double?2:1)]])) return false
  p.land.beds[i]=null
  p.land.harvests++
  return true
}
export function craft(p:Save,index:number) {
  const r=recipes[index]
  return !!r && p.farm[r.station]>=r.rank && exchangeGoods(p,r.materials,[[r.output,r.amount]])
}
export function sell(p:Save,i:number,now:number) {
  const s=p.land, today=day(now)
  if(s.soldDay!==today){ s.sales=0; s.soldDay=today }
  const price=i>=15?rules.premiumSale+saleBonus(p,i):rules.sale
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
export function deliver(p:Save,slot:number,refresh=false,charge=false) {
  const s=p.land, order=orders[s.orders[slot]]
  if(!order||p.level<=rules.animalWin) return false
  if(!refresh) {
    const rare=(s.delivered+1)%delivery.rareEvery===0
    if(!exchangeGoods(p,order.needs,rare?[[23,1]]:[])) return false
    if(charge)p.inventory[tools[s.delivered%tools.length]]++
    else p.coins+=order.pay
    if((s.delivered+1)%seasons.chain===0)p.inventory.mix++
    s.delivered++
    s.turn=rules.orderTurn
    if(s.delivered%delivery.toolEvery===0) p.inventory[tools[(s.delivered/delivery.toolEvery-1)%tools.length]]++
  }
  replace(p,slot)
  return true
}
