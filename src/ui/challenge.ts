import { races } from '../config/challenge'
import { finished,shareText,eventNumber,type EventKey } from '../core/challenge'
import { themes,chapterRule } from '../config/chapters'
import type { Save } from '../core/save'
import { button } from './components'
export function calendarPanel(p:Save){
  const card=(k:EventKey)=>{
    const s=p.events[k],end=finished(k,s),daily=k==='daily'
    const info=daily?'Попыток осталось · '+(races.attempts-s.attempts):'Пройдено · '+s.won+' из 3. За серию получишь заряд.'
    const rule=themes[chapterRule(eventNumber(k,s))]
    return `<article><h3>${daily?'Вызов дня':'Недельное испытание'}</h3>
      <small>${info}</small><p>${end?'Завершено':rule.join(' · ')}</p>
      ${!end?button('race-'+k,s.run?'Продолжить':'Начать'):''}
      ${s.attempts?button('share-'+k,'Поделиться','plum'):''}</article>`
  }
  return `<div class="overlay sheet diary"><div class="folio"><h2>Вызовы</h2>
    <small>У всех одинаковое поле. Без бонусов и инструментов. Обновление в 00:00 UTC, неделя начинается в понедельник.</small>
    ${card('daily')}${card('weekly')}<p role="status" id="resultText"></p>
    </div>${button('home','В долину')}</div>`
}
export async function shareScore(p:Save,key:EventKey,root:HTMLElement){
  const text=shareText(key,p.events[key]),label=root.querySelector<HTMLElement>('#resultText')!
  try{
    if(navigator.share){await navigator.share({text});return}
    await navigator.clipboard.writeText(text)
    label.textContent='Скопировано · '+text
  }catch(e){if((e as Error).name!=='AbortError'){label.textContent=text;label.style.userSelect='text'}}
  label.scrollIntoView({block:'nearest'})
}
