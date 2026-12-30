import { rules } from '../config/farm'
import { bedCount,capacity,cycles,pick,plant,total,yieldCount } from './products'
import { season } from './seasons'
import type { Save } from './save'

export function crops(p:Save,now:number){
  return p.land.beds.slice(0,bedCount(p)).map((bed,i)=>{
    if(!bed)return {i,bed,stage:0,amount:0,next:Infinity}
    const {end,delay}=bed
    const count=cycles(end,delay,now)
    const shoots=end-Math.floor(delay*2/3)
    const stage=count?3:now>=shoots?2:1
    const next=count>=rules.maxCycles?Infinity:stage===1?shoots:end+count*delay
    return {i,bed,stage,amount:yieldCount(p,i,now),next}
  })
}

// Reserve space in plot order. A harvest that does not fit stays on its bed.
export function harvestPlan(p:Save,now:number){
  const rows=crops(p,now)
  const free=capacity(p)-total(p)
  let amount=0,waiting=0
  const selected=rows.filter(row=>{
    if(!row.amount)return false
    if(row.amount+amount>free){
      waiting+=row.amount
      return false
    }
    amount+=row.amount
    return true
  })
  return {rows,free,amount,waiting,selected}
}

export function gather(p:Save,now:number,repeat:boolean){
  const {selected}=harvestPlan(p,now)
  for(const {i,bed} of selected){
    if(!bed||!pick(p,i,now))continue
    if(repeat)plant(p,i,bed.crop,now,bed.seasonal&&season(now).crop===bed.crop)
  }
  return selected.length
}

export function sowEmpty(p:Save,crop:number,now:number,seasonal=false){
  let planted=0
  for(let i=0;i<bedCount(p);i++)if(plant(p,i,crop,now,seasonal))planted++
  return planted
}
