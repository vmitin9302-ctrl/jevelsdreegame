import { effects, giftCoins, milestones, plots, rules, stages, zones, type Effect } from '../config/farm'
import { appearance, keySites } from '../config/buildings'
import { animalRules, species, traits } from '../config/breeds'
import { tools } from '../config/economy'
import { stars, type Save } from './save'
import type { Work } from './homestead'

export const buildingCount=(p:Save)=>p.farm.reduce((n,v)=>n+v,0)
export const crews=(p:Save)=>stars(p)>=rules.crewStars?2:1
export const openZone=(p:Save,z:number)=>stars(p)>=zones[z][0] && p.level>zones[z][1]
export const hasFarm=(p:Save)=>p.level>rules.farmWin || p.farm.slice(1).some(Boolean) || p.farm[0]>1
export const effectValue=(p:Save,k:Effect)=>p.farm.reduce((v,rank,i)=>
  v+(rank && plots[i].effect===k?effects[k][rank-1]:0),0)
export const hasPet=(p:Save,i:number)=>p.level>rules.animalWin && p.farm[species[i].site]>0
export function comfort(p:Save) {
  const furry=species.filter((s,i)=>hasPet(p,i)&&traits[s.first+p.land.pets[i].breed]==='cozy').length
  return p.garden.layout.filter(n=>n>=0).length+effectValue(p,'cozy')+p.land.styles.reduce((v,d)=>v+appearance.adornment[d],0)+furry
}
export function unlockedDesigns(p:Save,i:number) {
  const second=p.shop.owned.includes(13+i)||p.farm[i]>=appearance.newRank && stars(p)>=appearance.stars
  return !p.farm[i]?0:!second?1:keySites.includes(i) && p.land.delivered>=appearance.deliveries?3:2
}
export function redesign(p:Save,i:number,d:number) {
  if(!Number.isInteger(d)||d<0||d>=unlockedDesigns(p,i)) return false
  p.land.styles[i]=d
  return true
}
export function unlocks(p:Save) {
  const looks:string[]=[], areas:number[]=[]
  for(let i=0;i<plots.length;i++)for(let d=0;d<unlockedDesigns(p,i);d++) {
    const id=i+'-'+d
    if(!p.land.designs.includes(id)) { p.land.designs.push(id); if(d)looks.push(id) }
  }
  zones.forEach((_,z)=>{
    if(openZone(p,z)&&!p.land.opened.includes(z)){p.land.opened.push(z);areas.push(z)}
  })
  return {looks,areas}
}
export function plotInfo(p:Save,i:number,now=0) {
  const plot=plots[i], stage=p.farm[i], zone=zones[plot.zone]
  const lesson=i===0 && p.land.free && !stage && p.level>rules.lessonWin
  const locked=!lesson && !openZone(p,plot.zone) && !stage
  const full=stage>=stages.length
  const work=p.land.work.find(w=>w.site===i)
  const cost=lesson||full?0:Math.ceil(plot.cost*stages[stage]*(100-effectValue(p,'discount'))/100)
  const horse=p.land.pets[animalRules.horse]
  const speed=hasPet(p,animalRules.horse)&&horse.end>now?effectValue(p,'speed'):0
  const delay=full?0:Math.round(rules.duration[plot.zone][stage]*rules.ms*(1-speed/100))
  const canBuild=!locked && !full && !work && p.coins>=cost && p.land.work.length<crews(p)
  return {plot,stage,zone,locked,cost,canBuild,full,work,delay,lesson}
}
export function construct(p:Save,i:number,now:number) {
  if (!plots[i]) return false
  const {canBuild,cost,delay}=plotInfo(p,i,now)
  if(!canBuild) return false
  p.coins-=cost
  p.land.work.push({site:i,start:now,end:now+delay,paid:cost})
  return true
}
function complete(p:Save,i:number) {
  p.farm[i]++
  if(i===0) p.land.free=false
  const index=milestones.indexOf(buildingCount(p))
  const tool=index<0?null:tools[index%tools.length]
  if(tool){ p.coins+=giftCoins; p.inventory[tool]++ }
  return {site:i,coins:tool?giftCoins:0,tool}
}
export function settle(p:Save,now:number) {
  const finished=p.land.work.filter(w=>now>=w.end).sort((u,v)=>u.end-v.end)
  p.land.work=p.land.work.filter(w=>now<w.end)
  const gifts=finished.filter(w=>p.farm[w.site]<stages.length).map(w=>complete(p,w.site))
  if(!p.land.adopted && p.level>rules.animalWin) {
    const i=animalRules.adoptionSite
    if(!p.farm[i]&&!p.land.work.some(w=>w.site===i)) gifts.push(complete(p,i))
    p.land.adopted=!!p.farm[i]
  }
  return gifts
}
export const rushPrice=(w:Work,now:number)=>Math.max(0,Math.ceil((w.end-now)/(rules.ms*rules.speedSeconds)))
export const refund=(w:Work)=>Math.floor(w.paid*rules.refund)
export function changeWork(p:Save,i:number,now:number,rush:boolean) {
  const w=p.land.work.find(t=>t.site===i)
  if(!w || now>=w.end) return false
  if(rush){
    const cost=rushPrice(w,now)
    if(p.coins<cost) return false
    p.coins-=cost
    w.end=now
    if(w.start>=now) w.start=now-1
  }else{
    p.land.work=p.land.work.filter(t=>t!==w)
    p.coins+=refund(w)
  }
  return true
}
export function bonuses(p:Save,n:number) {
  const value={percent:effectValue(p,'percent'),flat:effectValue(p,'flat'),first:n===p.level?effectValue(p,'first'):0,
    turns:effectValue(p,'turns')+p.land.turn,hammer:0,mix:0,extra:0}
  p.farm.forEach((rank,i)=>{
    if (!rank) return
    const k=plots[i].effect
    if((k==='hammer'||k==='mix'||k==='extra') && n%effects[k][rank-1]===0) value[k]++
  })
  return value
}
