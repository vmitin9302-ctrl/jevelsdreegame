import { effects, giftCoins, milestones, plots, stages, zones } from '../config/farm'
import { tools } from '../config/economy'
import { stars, type Save } from './save'

export const buildingCount=(p:Save)=>p.farm.reduce((a,b)=>a+b,0)
export function plotInfo(p:Save,i:number) {
  const plot=plots[i], stage=p.farm[i], zone=zones[plot.zone]
  const locked=stars(p)<zone.stars
  const cost=stage<stages.length ? plot.cost*stages[stage] : 0
  return { plot,stage,zone,locked,cost,canBuild:!locked && cost>0 && p.coins>=cost }
}

export function construct(p:Save,i:number) {
  if (!plots[i]) return null
  const {canBuild,cost}=plotInfo(p,i)
  if (!canBuild) return null
  p.coins-=cost
  p.farm[i]++
  const index=milestones.indexOf(buildingCount(p))
  if (index<0) return {coins:0,tool:null}
  const tool=tools[index % tools.length]
  p.inventory[tool]++
  p.coins+=giftCoins
  return {coins:giftCoins,tool}
}

export function bonuses(p:Save,n:number) {
  const value={percent:0,flat:0,turns:0,hammer:0,mix:0,extra:0}
  p.farm.forEach((rank,i)=>{
    if (!rank) return
    const k=plots[i].effect, v=effects[k][rank-1]
    if (k==='percent' || k==='flat' || k==='turns') value[k]+=v
    else if (n % v===0) value[k]++
  })
  return value
}
