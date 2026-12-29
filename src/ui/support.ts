import {privacy as t,ru,words} from '../content/ru'
import {supportCode} from '../core/archive'
import {plan} from '../core/levels'
import type {Save} from '../core/save'
import {button} from './components'
import {sheet} from './options'
import {optedIn} from './statistics'
import app from '../../package.json' with {type:'json'}

const external='target="_blank" rel="noopener noreferrer"'
const reportURL='https://github.com/vmitin9302-ctrl/jevelsdreegame/issues/new'
export function permission(intro:boolean){
  const active=optedIn()
  return sheet(`<h2>${t.title}</h2><b>${active?t.active:t.inactive}</b>
    <p>${t.note}</p><p>${t.control}</p>
    ${button(active?'withdraw':'agree',active?t.off:t.on,active?'plum':'green')}
    <small id="notice" aria-live="polite"></small>`,intro?'resume':'settings',ru.back)
}
function details(p:Save){
  const agent=navigator.userAgent
  const device=/Android/.test(agent)?'Android':/iPhone|iPad|iPod/.test(agent)||
    (/Macintosh/.test(agent)&&navigator.maxTouchPoints>1)?'iOS':/Windows/.test(agent)?'Windows':
    /Macintosh/.test(agent)?'macOS':/Linux/.test(agent)?'Linux':t.unknown
  const browser=/Edg/.test(agent)?'Edge':/Firefox|FxiOS/.test(agent)?'Firefox':/Chrome|CriOS/.test(agent)?'Chrome':
    /Safari/.test(agent)?'Safari':t.unknown
  const mode=matchMedia('(display-mode: standalone)').matches?t.standalone:t.web
  const level=p.round?.level
  return [`Jevels Dree ${app.version}`,`${words.zone} ${level?.number??p.level} · seed ${level?.seed??plan(p.level).seed}`,
    `${device} · ${browser} · ${mode}`].join('\n')
}
export function support(p:Save,include=false){
  const body=include?supportCode(p):details(p)
  return sheet(`<h2>${include?t.safeCopy:t.help}</h2>
    <p>${include?t.caution:t.alert}</p>
    <textarea id="code" aria-label="${include?t.safeCopy:t.details}" rows="${include?5:3}" readonly>${body}</textarea>
    <small id="notice" aria-live="polite"></small>${button('copy',words.copy)}
    ${include?'':button('supportcode',t.safeCopy,'wood')+
      `<a class="contact" href="${reportURL}" ${external}>${t.form} ↗</a>
       <a class="contact" href="./about/#faq" ${external}>${t.faq}</a>`}`,
    include?'support':'settings',ru.back)
}
