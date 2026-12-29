import { goals,errands } from '../config/collection'
import { tools } from '../config/economy'
import { guestNeeds } from '../config/friendship'
import type { Save } from './save'
import { scores } from './tasks'

export function collection(p:Save){
  const s=scores(p),allBreeds=s.breeds+p.kennel.families.filter(f=>f.found).length
  const found=allBreeds+s.designs+s.visits+p.school.length
  const total=goals[1][1]+goals[2][1]+guestNeeds.length+goals[5][1]
  return {...s,allBreeds,school:p.school.length,found,total,percent:Math.min(100,Math.floor(found*100/total))}
}
export function awardGoal(p:Save,i:number,weekly:boolean){
  const paid=weekly?p.tasks.paid:p.tasks.badges
  if(paid.includes(i))return false
  if(weekly){
    const target=errands[i]
    if(!target||p.tasks.weekly[target[0]]<target[1])return false
    p.inventory[tools[i]]++
  }else{
    const goal=goals[i]
    if(!goal||collection(p)[goal[0]]<goal[1])return false
    if(!p.shop.owned.includes(i))p.shop.owned.push(i)
  }
  paid.push(i)
  return true
}
