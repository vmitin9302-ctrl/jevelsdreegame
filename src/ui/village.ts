import { people,houseLines,celebrations,festivalWins } from '../config/village'
import { schedule } from '../config/levelTemplates'
import { finale } from '../config/story'
import { decor } from '../config/market'
import { rules } from '../config/farm'
import { season } from '../core/seasons'
import { week } from '../core/market'
import type { Save } from '../core/save'
import { words,ru } from '../content/ru'
import { button } from './components'
import { frame,product,picture } from './farmArt'
import { backdrop } from './farm'

export function chapterScene(n:number){
  if((n-1)%schedule.chapter)return ''
  const i=(n-1)/schedule.chapter,z=i%words.chapters.length
  const title=n+schedule.chapter-1===finale?'Сердце источника':words.chapters[z][0]
  return `<div class="opening" style="background-image:url(${backdrop(z)})">
    ${frame('wonders',i%2)}<b>Глава ${i+1} · ${title}</b></div>`
}
export const levelVoice=(n:number)=>n%schedule.boss===0?'Лира запишет эту победу в летопись!':
  n%schedule.chapter===0?'Тимьян ждёт у моста с горячим пирогом.':''
export const constructionScene=(i:number)=>houseLines[i]?`<span class="building-scene">${picture(i,1,0)}${frame('wonders',Number(i===4))}</span>${houseLines[i]}`:''
export function village(p:Save,now:number){
  const id=season(now).decor,won=p.tasks.weekly.wins,done=p.village.festival===week(now)
  return `<div class="overlay sheet diary"><div class="folio"><h2>Площадь</h2>
    <h3>${celebrations[id-2]}</h3>
    <small>Выиграй пять полян за неделю. Праздник вернётся через четыре недели. Если украшение уже есть, получишь заряд ходов.</small>
    ${button('festival',done?'Получено':frame('wonders',4+id)+decor[id]+' · '+won+'/'+festivalWins,'green',done||won<festivalWins)}
    ${people.map(({key,steps,name,ending},i)=>{
      const step=steps[p.village[key]]
      return `<article><h3>${frame('wonders',i)} ${name}</h3><p>${step?.line??ending}</p>
        ${step?button('request-'+i,product(step.id)+ru.product[step.id]+' · '+p.land.supply[step.id]+'/'+step.count,'wood',
          p.level<=rules.farmWin||p.land.supply[step.id]<step.count):''}</article>`
    }).join('')}<small>Просьбы открываются вместе с фермой. За каждую — заряд инструмента.</small>
    </div>${button('book','В дневник')}</div>`
}
