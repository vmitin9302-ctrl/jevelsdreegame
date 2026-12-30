import { seasons as c } from '../config/seasons'
import { decor } from '../config/market'
import { designsFor,specialization } from '../core/seasons'
import type { Save } from '../core/save'
import { frame,go,pad } from './farmArt'
import { gem } from './components'
const art=(id:number)=>frame('wonders',4+id)
const places=['Слева','Центр','Справа']
export function ornaments(p:Save,slot=-1){
  const start=p.land.zone*c.slots
  return p.garden.layout.slice(start,start+c.slots).map((id,i)=>{
    if(id<0&&slot<0)return ''
    const name=(decor[id]??'Пустое место')+' · '+places[i]
    const mark=i===slot?gem(15):''
    return `<button data-do="yard-spot-${i}" aria-label="${name}" class="ornament pos${i} ${i===slot?'chosen':''}">
      ${id<0?frame('worksite',0,2,2):art(id)}${mark}</button>`
  }).join('')
}
export function landscaper(p:Save,now:number,slot:number,undo:boolean){
  const current=p.garden.layout[p.land.zone*c.slots+slot]
  const items=designsFor(p,now).map(i=>{
    const active=current===i
    return `<button data-do="yard-place-${slot}-${i}" aria-pressed="${active}" class="btn ${active?'green':'wood'}">${art(i)}${decor[i]}</button>`
  }).join('')
  return `<footer class="studio">
    ${pad(places.map((label,i)=>go('decorate-'+i,label,false,i===slot?'green':'wood')).join(''))}
    <div class="swatches">${items}</div>
    ${pad(go('remove-'+slot,'Убрать',current<0)+go('undo','Отменить',!undo)+go('map','Готово',false,'green'))}
  </footer>`
}
export function specialties(p:Save,site:number){
  if(p.farm[site]!==3||!c.stations.includes(site))return ''
  const k=specialization(p,site)
  return `<small>Ярмарка · продажа продукции +${c.premium}. Мастерская · создание зарядов дешевле на ${c.fee}.</small>`+
    c.choice.map((name,i)=>go('spec-'+site+'-'+(i+1),name+(k===i+1?' ✓':k?gem(10)+c.switchCost:''),k===i+1||k>0&&p.coins<c.switchCost)).join('')
}
