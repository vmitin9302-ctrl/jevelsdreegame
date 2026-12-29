import { qualityNames } from '../config/feel'
import {optedIn} from './statistics'
import { words as t,guide,ru,privacy as text } from '../content/ru'
import { button,icon } from './components'
import { pad } from './farmArt'
import type { Save } from '../core/save'
import { exportCode } from '../core/archive'

export const sheet=(html:string,action='resume',label=ru.ready)=>`<div class="overlay sheet">
  <div class="folio">${html}</div>${button(action,label)}</div>`
export function options(p:Save,paused:boolean,offline:string,event=false) {
  const switches=Object.keys(t.toggle) as (keyof typeof t.toggle)[]
  const toggles=switches.map(k=>button(k,(k==='music'?icon(9):k==='sound'?icon(10):'')+t.toggle[k]+' · '+(p[k]?t.on:t.off),'wood')).join('')
  const debug=import.meta.env.DEV?`<h3>${t.debug} · seed ${p.round?.level.seed??0}</h3>
    <span id="fps"></span><label>${t.zone} <input id="debug" type="number" min="1" value="${p.level}"></label>
    ${button('jump',t.jump,'plum')}${button('grant',t.grant)}`:''
  return sheet(`<h2>${paused?t.pause:t.settings}</h2>
    ${paused?pad((event?button('retire','Сдаться','plum'):button('restart',t.restart,'plum'))+button('home',ru.home,'wood'))+`<small>${t.spent}</small>`:''}
    ${!paused?`<div id="pack">${offline}</div>`:''}
    ${button('manual',guide.rules,'plum')}${toggles}${button('quality','Эффекты · '+qualityNames[p.quality],'wood')}<small>${t.lang}</small>
    ${button('support',text.help,'plum')}
    ${button('statistics',text.title+' · '+(optedIn()?t.on:t.off),'wood')}
    ${optedIn()?button('log',t.log,'wood'):''}
    ${!paused?button('export',t.export)+button('import',t.import,'wood')+button('reset',t.reset,'plum'):''}
    ${debug}`,'resume',paused?t.resume:ru.ready)
}
export function transfer(p:Save,read:boolean) {
  return sheet(`<h3>${read?t.paste:t.export}</h3>
    <textarea id="code" rows="6" aria-label="${t.export}" ${read?'':'readonly'}>${read?'':exportCode(p)}</textarea>
    <div id="notice" aria-live="polite"></div>
    ${button(read?'decode':'copy',read?t.import:t.copy,'wood')}`,'settings',ru.back)
}
export function confirmAction(q:string,id:string,label:string) {
  return sheet(`<p>${q}</p>${button(id,label,'plum')}`,'resume',t.cancel)
}
export function fps(el:Element) {
  let start=performance.now(),frames=0
  function update(tick:number){
    if(!el.isConnected)return
    if(++frames>=25){
      el.textContent=Math.round(frames*1000/(tick-start))+' FPS'
      start=tick
      frames=0
    }
    requestAnimationFrame(update)
  }
  requestAnimationFrame(update)
}
