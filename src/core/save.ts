import type { Quality } from '../config/feel'
import { neighbours } from './village'
import { mergeFields } from './homestead'
import { curriculum } from '../config/school'
import { price, rewards, tools, type Tool } from '../config/economy'

import { kennel,readKennel } from './nursery'
import { gardenState,readGarden } from './seasons'
import { calendar,readCalendar } from './challenge'
import { shopState,readShop } from './market'
import { story, readStory } from './story'
import { homestead, reviveLand } from './homestead'
import { readTasks, tasks } from './tasks'
import { restoreRound, type Round } from './round'
import { plots, stages } from '../config/farm'

export function initial() {
  return {
    version:5 as const, story:story(), village:neighbours(), school:[] as number[], events:calendar(), kennel:kennel(), garden:gardenState(), shop:shopState(), intro:false, quality:'auto' as Quality, rainbowCard:false, vibration:true, reduced:false, shake:true, autoHint:true, tasks:tasks(),
    round:null as Round|null, lostAt:0, failures:0, land:homestead(), farm:plots.map(()=>0), coins:rewards.wallet, level:1, stars:{} as Record<number,number>,
    inventory:{ hammer:rewards.stock, mix:rewards.stock, extra:rewards.stock },
    ranks:{ hammer:1, mix:1, extra:1 }, sound:true, music:true
  }
}
export type Save = ReturnType<typeof initial>
export const stars = (p:Save) => Object.values(p.stars).reduce((sum,v)=>sum+v,0)
export const count = (value:unknown, fallback=0) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : fallback

export function restore(raw:string|null): Save {
  const p = initial()
  if (!raw) return p
  try {
    const data = JSON.parse(raw)
    if (data.version === 1) {
      data.level = count(data.completed)+1
      data.inventory = data.boosters
    } else if (data.version !== 2 && data.version !== 3 && data.version !== 4 && data.version !== 5) return p
    p.farm = plots.map((_,i)=>Math.min(stages.length,count(data.farm?.[i])))
    p.land=reviveLand(data.land)
    if (data.version<4 && p.farm[0]) p.land.free=false
    p.level = Math.max(1,count(data.level,1))
    p.coins = count(data.coins,p.coins)
    for (const [key,n] of Object.entries(data.stars ?? {}))
      if (count(+key) && +key < p.level && count(n)) p.stars[+key] = Math.min(3,count(n))
    if(Array.isArray(data.school))p.school=[...new Set<number>(data.school.filter((n:number)=>Number.isSafeInteger(n)&&n>=0&&n<curriculum.length))]
    p.village=mergeFields(neighbours(),data.village)
    p.garden=readGarden(data.garden)
    p.kennel=readKennel(data.kennel)
    p.shop=readShop(data.shop)
    p.story=readStory(data.story,p.level,p.stars)
    for (const k of tools) {
      p.inventory[k] = count(data.inventory?.[k],p.inventory[k])
      p.ranks[k] = Math.max(1,Math.min(price.length+1,count(data.ranks?.[k],1)))
    }
    p.intro=data.version<5 || data.intro===true
    if(data.quality==='high'||data.quality==='low')p.quality=data.quality
    p.rainbowCard=data.rainbowCard===true
    p.reduced=data.reduced===true
    p.shake=data.shake!==false
    p.vibration=data.vibration!==false
    p.autoHint=data.autoHint!==false
    p.tasks=readTasks(data.tasks)
    p.lostAt=count(data.lostAt)
    p.failures=count(data.failures)
    p.round=restoreRound(data.round,p)
    p.events=readCalendar(data.events,p)
    p.sound = data.sound !== false
    p.music = data.music !== false
    return p
  } catch { return initial() }
}

export function upgrade(p:Save, k:Tool) {
  const cost = price[p.ranks[k]-1]
  if (!cost || p.coins < cost) return false
  p.coins -= cost
  p.ranks[k]++
  return true
}
