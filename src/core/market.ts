import { seasons } from '../config/seasons'
import { specialization } from './seasons'
import { tools } from '../config/economy'
import { plots } from '../config/farm'
import { commerce as c,formulas } from '../config/market'
import { starStep } from '../config/story'
import { mergeFields } from './homestead'
import { day,exchangeGoods } from './products'
import { stars,type Save } from './save'

export const shopState=()=>({steps:0,medals:0,week:-1,gifts:0,owned:[] as number[]})
export function readShop(data:ReturnType<typeof shopState>|undefined){
  const s=mergeFields(shopState(),data)
  if(Array.isArray(data?.owned))s.owned=[...new Set(data.owned.filter(n=>Number.isInteger(n)&&n>=0&&n<37))]
  return s
}
export const week=(now:number)=>Math.floor((day(now)+3)/7)
export function stock(now:number){
  const d=day(now)
  return [d%6,6+week(now)%7,13+d%plots.length]
}
export const giftsLeft=(p:Save,now:number)=>c.limit-(week(now)>p.shop.week?0:p.shop.gifts)
export function trade(p:Save,action:string,i:number,now:number){
  const s=p.shop
  if(action==='claimstar'){
    if(i!==s.steps||stars(p)<(i+1)*starStep)return false
    if(i%2)p.inventory[tools[Math.floor(i/2)%3]]++
    else p.coins+=c.starCoins
    s.steps++
  }else if(action==='claimcrown'){
    if(i!==s.medals||p.story.crowns.length<(i+1)*c.crowns)return false
    s.medals++
    p.inventory[tools[i%3]]++
  }else if(action==='buy'){
    const price=c.prices[stock(now).indexOf(i)]
    if(!price||s.owned.includes(i)||p.coins<price)return false
    s.owned.push(i)
    p.coins-=price
  }else if(action==='donate'){
    if(!tools[i]||p.coins<c.donation||giftsLeft(p,now)<=0||week(now)<s.week)return false
    if(s.week<week(now)){s.week=week(now);s.gifts=0}
    s.gifts++
    p.coins-=c.donation
    p.inventory[tools[i]]++
  }else return false
  return true
}
export const forgePrice=(p:Save,i:number)=>c.forge-(specialization(p,formulas[i]?.station)===2?seasons.fee:0)
export function forge(p:Save,i:number){
  const r=formulas[i]
  if(!r||!p.farm[r.station]||p.coins<forgePrice(p,i)||!exchangeGoods(p,r.cost,[]))return false
  p.coins-=forgePrice(p,i)
  p.inventory[tools[i]]++
  return true
}
