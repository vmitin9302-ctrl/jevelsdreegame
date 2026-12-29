import {journey} from '../config/progress'
import type {Tool} from '../config/economy'

const names=['session','end','back','intro.first','intro.second','intro.skip','intro.play','tutorial.move',
  'start','won','lost.no-turns','restart','trial.start','trial.won','trial.lost.no-turns',
  'purchase.revive','farm.purchase','build','complete','order'] as const
export type Kind=typeof names[number]|`booster.${Tool}`|`purchase.${Tool}`
type Entry={name:Kind;level:number;value:number;day:number}
type Summary={starts:number;wins:number;losses:number;firstWin:number|null}
const funnel=['intro','second','skip','play','move','win1','win2','win3','build','complete','order']
export function freshMetrics(since:number){
  return {format:'JD-local-1' as const,since,sessions:0,d1:false,d7:false,
    firstBuildSec:null as number|null,firstCompleteSec:null as number|null,
    funnel:[] as string[],levels:{} as Record<number,Summary>,events:[] as Entry[]}
}
type Metrics=ReturnType<typeof freshMetrics>
function localDay(ms:number){
  const date=new Date(ms)
  return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000
}
export function record(m:Metrics,now:number,name:Kind,level:number,value=0){
  const day=Math.max(0,localDay(now)-localDay(m.since))
  const seconds=Math.max(0,Math.ceil((now-m.since)/1000))
  if(day===1)m.d1=true
  if(day===7)m.d7=true
  if(name==='session')m.sessions++
  const step=(key:string)=>{if(!m.funnel.includes(key))m.funnel.push(key)}
  if(name.startsWith('intro.'))step(name==='intro.first'?'intro':name.slice(6))
  if(name==='tutorial.move')step('move')
  if(name==='won'&&level<=3)step('win'+level)
  if(name==='build'||name==='order'||name==='complete')step(name)
  if(name==='build'&&value===0)m.firstBuildSec??=seconds
  if(name==='complete'&&value===0&&m.firstBuildSec!==null)m.firstCompleteSec??=Math.max(seconds,m.firstBuildSec)
  if(level>=1&&level<=20){
    if(name==='start'){
      const c=m.levels[level]??={starts:0,wins:0,losses:0,firstWin:null}
      c.starts++
    }
    const c=m.levels[level]
    if(c&&name==='lost.no-turns')c.losses++
    if(c&&name==='won'&&c.wins<c.starts){
      c.wins++
      c.firstWin??=c.starts
    }
  }
  m.events.push({day,name,level,value})
  if(m.events.length>journey.events)m.events.splice(0,m.events.length-journey.events)
}

// Only project allowed counters, relative days and event kinds into a transferable report.
export function report(m:Metrics){
  const number=(x:number)=>Number.isSafeInteger(x)&&x>=0?x:0
  const maybe=(x:number|null)=>x===null?null:number(x)
  const levels:Record<number,Summary>={}
  for(let n=1;n<=20;n++){
    const c=m.levels[n]
    if(c)levels[n]={starts:number(c.starts),wins:number(c.wins),losses:number(c.losses),firstWin:maybe(c.firstWin)}
  }
  return {format:'JD-local-1' as const,sessions:number(m.sessions),d1:m.d1===true,d7:m.d7===true,
    ageDays:number(m.events.at(-1)?.day??0),levels,
    firstBuildSec:maybe(m.firstBuildSec),firstCompleteSec:maybe(m.firstCompleteSec),
    funnel:funnel.filter(step=>m.funnel.includes(step)),
    events:m.events.slice(-journey.events).filter(e=>names.some(k=>k===e.name)||
      /^(purchase|booster)\.(hammer|mix|extra)$/.test(e.name)).map(e=>({
        day:number(e.day),level:number(e.level),name:String(e.name),value:number(e.value)
      }))}
}
