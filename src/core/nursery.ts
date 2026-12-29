import { species,traits,animalRules as a } from '../config/breeds'
import { bonding } from '../config/friendship'
import { nursery as c } from '../config/nursery'
import { choice } from './levels'
import { Bomb,special,Apple,color } from './board'
import { hasPet } from './farm'
import { mergeFields } from './homestead'
import { exchangeGoods } from './products'
import { next } from './random'
import type { Round } from './round'
import type { Save } from './save'

const family=()=>({partner:-1,affection:0,arrival:0,grown:0,child:0,trait:0,rare:false,found:false,
  lessons:0,trick:0,walk:0,ready:0})
export const kennel=()=>({helper:-1,families:species.map(family)})
export function readKennel(data:ReturnType<typeof kennel>|undefined){
  const s=mergeFields(kennel(),data)
  if(![a.cat,a.dog].includes(s.helper))s.helper=-1
  s.families.forEach((f,i)=>{
    mergeFields(f,data?.families?.[i])
    const b=species[i]
    if(f.partner>=b.count)f.partner=-1
    if(f.child<0||f.child>=b.count)f.child=0
    if(!traits[f.trait])f.trait=b.first
    if(f.trick<0||f.trick>3)f.trick=0
  })
  return s
}
export const tricks=(p:Save,i:number)=>c.training.filter(n=>p.kennel.families[i].lessons>=n).length
export const headcount=(p:Save,i:number)=>{
  const f=p.kennel.families[i]
  return Number(hasPet(p,i))+Number(f.partner>=0)+Number(!!f.arrival)
}
export const places=(p:Save,i:number)=>p.farm[species[i].site]
export function breed(p:Save,i:number,now:number){
  const f=p.kennel.families[i],s=species[i],pet=p.land.pets[i]
  const friendly=(n:number)=>1+Math.floor(n/bonding.perHeart)>=c.friendship
  if(!hasPet(p,i)||f.partner<0||f.arrival||headcount(p,i)>=places(p,i)||!friendly(pet.love)||!friendly(f.affection))return false
  if(!exchangeGoods(p,[[s.food,1]],[]))return false
  const seed=p.land.seed=next(p.land.seed)
  f.arrival=now+c.wait
  f.grown=f.arrival+c.growing
  f.child=seed%2?f.partner:pet.breed
  f.trait=s.first+(next(seed)%2?pet.breed:f.partner)
  f.rare=c.rare.includes(i)&&next(next(seed))%100<c.chance
  return true
}
export function register(p:Save,now:number){
  let changed=false
  for(const f of p.kennel.families)if(f.rare&&!f.found&&now>=f.arrival){f.found=true;changed=true}
  return changed
}
export function tend(p:Save,i:number,action:string,k:number,now:number){
  if(!hasPet(p,i))return false
  const f=p.kennel.families[i]
  switch(action){
    case 'invite':
      if(f.partner>=0||places(p,i)<2||p.coins<c.invite)return false
      f.partner=(p.land.pets[i].breed+1)%species[i].count
      p.coins-=c.invite
      break
    case 'bond':if(f.partner<0)return false
      f.affection+=c.care
      break
    case 'pair':return breed(p,i,now)
    case 'grow':
      if(!f.arrival||now<f.grown)return false
      register(p,now)
      f.partner=f.child
      f.arrival=f.grown=f.affection=0
      f.rare=false
      break
    case 'learntrick':
      if(k<0||k>tricks(p,i))return false
      f.trick=k
      break
    case 'walk':
      if(f.walk>now)return false
      if(!f.walk)f.walk=now+c.walk
      else{
        const seed=p.land.seed=next(p.land.seed)
        if(seed%3===0&&p.land.visit<0)p.land.visit=next(seed)%5
        else p.coins+=5+seed%16
        f.walk=0
      }
      break
    case 'guide':
      if(i!==a.cat&&i!==a.dog)return false
      p.kennel.helper=p.kennel.helper===i?-1:i
      break
    default:return false
  }
  return true
}
export function summon(p:Save,r:Round,now:number){
  const i=r.helper??-1,f=p.kennel.families[i]
  if(r.event||r.assisted||r.settled||r.turns<=0||!f||f.ready>now||!hasPet(p,i))return false
  if(i===a.dog)r.turns++
  else if(i===a.cat){
    const b=r.board
    const hit=choice(r.level,b,r.level.amount-r.progress)
    const valid=(j:number)=>b.tiles[j]!==Apple&&!special(b.tiles[j])&&!b.field?.blocks[j]
    const index=hit?.result.steps[0]?.removed.find(j=>!hit.pair.includes(j)&&valid(j))??b.tiles.findIndex((_,j)=>valid(j))
    if(index<0)return false
    b.tiles[index]=Bomb*10+color(b.tiles[index])
    r.turn=-1
  }else return false
  r.assisted=true
  f.ready=now+c.rest
  return true
}
