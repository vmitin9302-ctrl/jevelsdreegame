import { seasons as c } from '../config/seasons'
import { decor } from '../config/market'
import { ru } from '../content/ru'
import { designsFor,season,specialization } from '../core/seasons'
import type { Save } from '../core/save'
import { frame,go,pad } from './farmArt'
import { gem } from './components'
const art=(id:number)=>frame('wonders',4+id)
export function ornaments(p:Save){
  const start=p.land.zone*c.slots
  return p.garden.layout.slice(start,start+c.slots).map((id,i)=>id<0?'':`<i class="ornament pos${i}">${art(id)}</i>`).join('')
}
export function landscaper(p:Save,now:number,slot:number){
  const s=season(now),current=p.garden.layout[p.land.zone*c.slots+slot]
  return `<p>${s.name} · ${ru.zone[p.land.zone]}. Выбери место и предмет. Повторный выбор перемещает украшение.</p>
    ${pad(['Слева','Центр','Справа'].map((label,i)=>go('decorate-'+i,label,false,i===slot?'green':'wood')).join(''))}
    ${designsFor(p,now).map(i=>go('place-'+slot+'-'+i,art(i)+decor[i]+(current===i?' ✓':''))).join('')}
    ${go('remove-'+slot,'Убрать',current<0)}<small>Каждый предмет добавляет единицу уюта. Сезонный декор возвращается через четыре недели.</small>`
}
export function specialties(p:Save,site:number){
  if(p.farm[site]!==3||!c.stations.includes(site))return ''
  const k=specialization(p,site)
  return `<small>Ярмарка · продажа продукции +${c.premium}. Мастерская · создание зарядов дешевле на ${c.fee}.</small>`+
    c.choice.map((name,i)=>go('spec-'+site+'-'+(i+1),name+(k===i+1?' ✓':k?gem(10)+c.switchCost:''),k===i+1||k>0&&p.coins<c.switchCost)).join('')
}
