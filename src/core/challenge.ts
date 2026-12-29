import { races } from '../config/challenge'
import { tools } from '../config/economy'
import { mergeFields } from './homestead'
import type { Level } from './levels'
import { week } from './market'
import { day } from './products'
import { next } from './random'
import { begin,status,restoreRound,type Round } from './round'
import { initial,type Save } from './save'

const lane=()=>({epoch:-1,attempts:0,won:0,points:0,run:null as Round|null})
export const calendar=()=>({daily:lane(),weekly:lane()})
export type EventKey=keyof ReturnType<typeof calendar>
const keys=['daily','weekly'] as const
export function rollover(p:Save,now:number){
  let changed=false
  for(const key of keys){
    const epoch=key==='daily'?day(now):week(now)
    if(epoch<=p.events[key].epoch)continue
    p.events[key]={...lane(),epoch}
    changed=true
  }
  return changed
}
export function eventNumber(key:EventKey,s:ReturnType<typeof lane>){
  const daily=key==='daily'
  const seed=next(s.epoch^(daily?races.daySalt:races.weekSalt))
  const start=races.first+seed%races.blocks*races.cycle
  return start+(daily?seed%races.cycle:seed%4*30+next(seed)%8+s.won*9)
}
export function readCalendar(data:ReturnType<typeof calendar>|undefined,p:Save){
  const fresh=calendar()
  for(const key of keys){
    const s=mergeFields(fresh[key],data?.[key])
    const r=data?.[key]?.run
    if(r?.event===key&&r.kit?.length===0)s.run=restoreRound(r,p,eventNumber(key,s))
  }
  return fresh
}
export const finished=(key:EventKey,s:ReturnType<typeof lane>)=>key==='daily'?s.won>0||s.attempts>=races.attempts&&!s.run:s.won>=races.rounds
export function openEvent(p:Save,key:EventKey,now:number,l:Level){
  rollover(p,now)
  const s=p.events[key]
  if(finished(key,s)||l.number!==eventNumber(key,s)||l.design.quest==='trial')return null
  if(s.run)return s.run
  s.attempts++
  s.run=begin(l,initial(),[])
  s.run.event=key
  return s.run
}
export function closeEvent(p:Save,key:EventKey,now:number,retire=false){
  const before=p.events[key]
  rollover(p,now)
  const s=p.events[key],run=s.run
  if(before!==s||!run)return {won:false,message:'Срок вызова истёк'}
  const won=status(run)==='won'
  if(!retire&&!won&&status(run)==='active')return {won:false,message:'Партия продолжается'}
  s.run=null
  if(!won)return {won,message:'Попытка завершена'}
  s.points+=run.points
  s.won++
  const tool=tools[s.epoch%tools.length]
  if(key==='weekly'&&finished(key,s)){
    p.inventory[tool]++
    return {won,message:'Неделя пройдена! Заряд в рюкзаке'}
  }
  return {won,message:'Победа!'}
}
export function shareText(key:EventKey,s:ReturnType<typeof lane>){
  const daily=key==='daily'
  const marks=Array.from({length:3},(_,i)=>daily?i>=s.attempts?'⬜':i===s.attempts-1?(s.run?'🟨':s.won?'🟩':'🟥'):'🟥':i<s.won?'🟩':'⬜').join('')
  return `Jevels Dree · ${daily?'День':'Неделя'} №${s.epoch}\n${marks}\n${s.points} очков`
}
