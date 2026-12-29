import { curriculum } from '../config/school'
import type { Save } from '../core/save'
import { sentinels,themes,eliteAt } from '../config/chapters'
import { progression, type Feature } from '../config/levelTemplates'
import { matrix, obstacles, sources, type Obstacle } from '../config/obstacles'
import { hazardRules, traps, type Trap } from '../config/traps'
import { mechanics, type Mechanic } from '../config/mechanics'
import { goalNames,guide as g,tips } from '../content/ru'
import type { Level } from '../core/levels'
import type { Round } from '../core/round'
import { frame } from './farmArt'
import { button, gem } from './components'

export function symbol(item:Feature) {
  if(obstacles.includes(item as Obstacle))return frame('blocks',obstacles.indexOf(item as Obstacle))
  if(traps.includes(item as Trap))return frame('blocks',hazardRules[item as Trap].frame)
  return frame('riddles',7+mechanics.indexOf(item as Mechanic))
}
export function goal(l:Level) {
  if(l.design.boss)return frame('wonders',sentinels[l.design.boss].portrait)
  const k=l.design.quest
  if(k==='normal'||k==='dual') return gem(({gem:l.target,apple:9,ice:8,score:11})[l.goal])
  return frame('riddles',({keys:0,rescue:1,lights:2,water:3,runes:4,keeper:5,trial:11})[k])
}
export const label=(l:Level)=>l.design.boss?sentinels[l.design.boss].name:g.quests[l.design.quest]||goalNames[l.goal]
export const briefing=(l:Level)=>tips[l.number-1]??g.explain[l.design.quest]
export function lesson(l:Level,fresh:boolean) {
  const topic=eliteAt(l.number)?'elite'+eliteAt(l.number):l.design.lesson
  const index=curriculum.findIndex(item=>item.id===topic)
  const link=index<0?'':`<button class="lesson-link" data-do="learn-${index}">Открыть урок</button>`
  const theme=themes[l.design.theme]
  const header=theme?`<small>${theme[0]} · ${theme[1]}</small>`:''
  const k=l.design.lesson
  if(l.design.boss)return header+'<p>'+sentinels[l.design.boss].tip+'</p>'
  if(eliteAt(l.number))return header+link+'<p>Элита · лишний слой. Лучи и бомбы снимают по два.</p>'
  return header+link+(fresh&&k?`<p class="lesson">${symbol(k)} <b>${g.entries[k][0]}</b> · ${g.entries[k][1]}</p>`:`<p>${briefing(l)}</p>`)
}
export function reference(paused:boolean,p:Save) {
  return `<div class="overlay sheet manual"><div class="folio"><h2>${g.rules}</h2>
    ${button('school','Школа садовницы','wood')}
    ${p.story.restored?button('scene','Как вернулся ручей'):''}<p>${g.manual}</p><small>${g.layers}</small>
    <article><h3>${gem(6)} Радуга</h3><p>${curriculum[2].hint}</p>
      <small>Можно провести пальцем или быстро коснуться двух соседей. Две Радуги бьют по всему полю.</small>
      ${[2,6,7].map(i=>button('learn-'+i,curriculum[i].title,'wood')).join('')}</article>
    ${progression.map(({item:k,n})=>{
      const b=matrix[k as Obstacle]
      return `<article><h3>${symbol(k)} ${g.entries[k][0]} · ${n}</h3><p>${g.entries[k][1]}</p>
        ${b?`<small>${sources.map((s,i)=>g.damage[i]+' '+b.damage[s]).join(' · ')}</small>`:''}</article>`
    }).join('')}
    ${Object.entries(g.explain).map(([key,info])=>key==='normal'?'':`<article><h3>${g.quests[key as keyof typeof g.quests]}</h3>${info}</article>`).join('')}
    </div>${button(paused?'pause':'settings',g.back)}</div>`
}
export function warning(r:Round) {
  const f=r.board.field
  if(!f)return ''
  const h=f.hazard
  const text:string[]=[]
  if(h)text.push(symbol(h.kind)+g.entries[h.kind][0]+' · '+h.left+(h.left===1?' !':''))
  const pattern=sentinels[f.boss??0],step=pattern.order[f.done]
  if(f.theme!==undefined&&f.theme>=0&&!f.turn)text.push(themes[f.theme][0])
  if(f.quest==='keeper'&&f.done<3)text.push(g.phase+' '+(f.done+1)+' · '+g.steps[step]+
    (step===2?gem(f.seed%r.board.palette):'')+' '+f.phase+'/'+pattern.targets[f.done])
  if(f.quest==='water'||f.quest==='runes')text.push(g.rune+' '+f.targets.map((_,i)=>i+1+f.done).join(' → '))
  if(f.quest==='dual'||r.level.number===11)text.push(symbol('grass')+f.blocks.filter(b=>b?.kind==='grass').length)
  return text.length?`<div class="advice">${text.join(' · ')}</div>`:''
}
