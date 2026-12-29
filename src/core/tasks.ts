import { achievements, chores, journey } from '../config/progress'
import { species } from '../config/breeds'
import { rules } from '../config/farm'
import { mergeFields } from './homestead'
import type { Save } from './save'
import { buildingCount,hasPet } from './farm'
import { breedCount } from './pets'

const counters=()=>({wins:0,feed:0,combo:0})
export function tasks() {
  return {week:-1,weekly:counters(),badges:[] as number[],paid:[] as number[],total:counters(),today:counters(),day:-1,gift:false,claims:[] as number[],earned:[] as number[]}
}
export function readTasks(input:ReturnType<typeof tasks>|undefined) {
  const t=mergeFields(tasks(),input)
  mergeFields(t.today,input?.today)
  mergeFields(t.total,input?.total)
  mergeFields(t.weekly,input?.weekly)
  for(const k of ['badges','paid'] as const)if(Array.isArray(input?.[k]))t[k]=input![k].filter(Number.isSafeInteger)
  if(Array.isArray(input?.claims))t.claims=input.claims.filter(Number.isSafeInteger)
  if(Array.isArray(input?.earned))t.earned=input.earned.filter(Number.isSafeInteger)
  return t
}
export function refresh(p:Save,now:number) {
  const day=Math.floor(now/rules.day)
  const week=Math.floor((day+3)/7)
  if(p.tasks.week<week)Object.assign(p.tasks,{week,weekly:counters(),paid:[]})
  if(p.tasks.day>=day) return false
  Object.assign(p.tasks,{day,today:counters(),claims:[],gift:false})
  return true
}
export function countTask(p:Save,k:keyof ReturnType<typeof counters>,n=1) {
  p.tasks.total[k]+=n
  p.tasks.today[k]+=n
  p.tasks.weekly[k]+=n
}
export function scores(p:Save) {
  const s=p.land
  return {...p.tasks.total,build:buildingCount(p),visits:s.guests.length,orders:s.delivered,
    animals:species.filter((_,i)=>hasPet(p,i)).length+s.guests.length,
    harvest:s.harvests,stars:Object.values(p.stars).reduce((v,n)=>v+n,0),
    breeds:species.reduce((v,_,i)=>v+breedCount(p,i),0),designs:s.designs.length,trials:s.trials.length,
    fair:Number(s.prize),wins:p.level-1}
}
export function claim(p:Save,k:'gift'|'daily'|'award',i:number) {
  const t=p.tasks
  if(k==='gift'){
    if(t.gift)return false
    t.gift=true
    p.coins+=journey.gift
    return true
  }
  const daily=k==='daily', item=daily?chores[i]:achievements[i]
  const list=daily?t.claims:t.earned
  const values=daily?{...scores(p),...t.today}:scores(p)
  if(!item||list.includes(i)||values[item[0]]<item[1])return false
  list.push(i)
  p.coins+=daily?journey.dailyPrize:journey.award
  return true
}
