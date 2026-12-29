import { achievements, chores, journey } from '../config/progress'
import { words as t } from '../content/ru'
import { scores } from '../core/tasks'
import type { Save } from '../core/save'
import { button, gem } from './components'
import { frame } from './farmArt'

export function rewardsPanel(p:Save) {
  const s=scores(p)
  const list=(daily:boolean)=>(daily?chores:achievements).map(([k,count],i)=>{
    const now=Math.min(count,(daily?{...s,...p.tasks.today}:s)[k])
    const given=(daily?p.tasks.claims:p.tasks.earned).includes(i)
    const text=(daily?t.dailies:t.titles)[i]
    return `<article><b>${text} · ${now}/${count}</b>
      ${button((daily?'daily-':'award-')+i,given?t.done:t.collect+gem(10)+(daily?journey.dailyPrize:journey.award),'green',given||now<count)}</article>`
  }).join('')
  return `<div class="overlay sheet"><div class="folio"><h2>${frame('riddles',14)} ${t.awards}</h2>
    ${button('gift',p.tasks.gift?t.done:t.gift+gem(10)+journey.gift,'wood',p.tasks.gift)}
    <h3>${t.tasks}</h3>${list(true)}<h3>${t.badges}</h3>${list(false)}
    </div>${button('resume',t.leave)}</div>`
}
