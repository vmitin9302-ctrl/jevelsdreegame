import { goals,errands } from '../config/collection'
import { tools } from '../config/economy'
import { decor } from '../config/market'
import { toolNames } from '../content/ru'
import { collection } from '../core/collection'
import type { Save } from '../core/save'
import { button } from './components'
import { frame } from './farmArt'
export function album(p:Save){
  const c=collection(p)
  const row=(id:string,title:string,got:number,need:number,done:boolean,prize:string)=>
    `<article><b>${title} · ${Math.min(got,need)}/${need}</b>${button(id,done?'Получено':prize,'green',done||got<need)}</article>`
  return `<div class="overlay sheet diary collection"><div class="folio">
    <h2>Книга долины</h2><h3>${p.story.restored?'Хранительница источника':'Садовница'}</h3>
    <p>${frame('wonders',11)} Коллекция · ${c.percent}% (${c.found}/${c.total})</p>
    <small>Породы, гости, дизайны и уроки. Корон за чистые победы · ${p.story.crowns.length}</small>
    <h3>До понедельника UTC</h3>
    ${errands.map(([k,n,title],i)=>row('weekgoal-'+i,title,p.tasks.weekly[k],n,p.tasks.paid.includes(i),toolNames[tools[i]])).join('')}
    <h3>Большие цели</h3>
    ${goals.map(([k,n,title],i)=>row('badge-'+i,title,c[k],n,p.tasks.badges.includes(i),frame('wonders',i+4)+decor[i])).join('')}
    </div>${button('book','В дневник')}</div>`
}
