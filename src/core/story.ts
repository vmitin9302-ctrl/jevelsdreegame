import { finale } from '../config/story'
import type { Round } from './round'
import type { Save } from './save'

export const story=()=>({restored:false,seen:false,crowns:[] as number[]})
export function readStory(input:ReturnType<typeof story>|undefined,level:number,stars:Record<number,number>){
  const restored=level>finale
  const crowns=Array.isArray(input?.crowns)?input.crowns.filter(n=>Number.isSafeInteger(n)&&stars[n]===3):[]
  return {restored,seen:restored&&input?.seen!==false,crowns:[...new Set(crowns)]}
}
export function markVictory(p:Save,r:Round){
  const n=r.level.number
  if(n===finale&&n===p.level)p.story.restored=true
  if(p.stars[n]!==3||p.story.crowns.includes(n)||r.easy||r.revived||r.assisted||Object.values(r.uses).some(Boolean))return false
  p.story.crowns.push(n)
  return true
}
export function unveil(p:Save){
  if(!p.story.restored||p.story.seen)return false
  p.story.seen=true
  return true
}
