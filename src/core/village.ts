import {people,festivalWins} from '../config/village'
import {tools} from '../config/economy'
import {rules} from '../config/farm'
import {exchangeGoods} from './products'
import {season} from './seasons'
import {week} from './market'
import type {Save} from './save'
export const neighbours=()=>({hedge:0,owl:0,festival:-1})
export function helpNeighbour(p:Save,i:number){
  const npc=people[i]
  if(!npc||p.level<=rules.farmWin)return false
  const k=p.village[npc.key],step=npc.steps[k]
  if(!step||!exchangeGoods(p,[[step.id,step.count]],[]))return false
  p.village[npc.key]++
  p.inventory[tools[k]]++
  return true
}
export function celebrate(p:Save,now:number){
  const w=week(now),id=season(now).decor
  if(p.tasks.week!==w||p.tasks.weekly.wins<festivalWins||p.village.festival>=w)return false
  p.village.festival=w
  if(p.shop.owned.includes(id))p.inventory.extra++
  else p.shop.owned.push(id)
  return true
}
