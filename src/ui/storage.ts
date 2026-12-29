import {beginSession,endSession,consent} from './statistics'
import { words as t } from '../content/ru'
import { pack,recover,unpack } from '../core/archive'
import { refresh } from '../core/tasks'
import { button } from './components'

const key='jevels.dree', spare=key+'.backup', journal=key+'.events'
export function vault(root:HTMLElement) {
  let last:string|null=null,backup:string|null=null,warning='',locked=false
  try {
    last=localStorage.getItem(key)
    backup=localStorage.getItem(spare)
    localStorage.removeItem(journal)
  }
  catch {warning=t.noStore}
  const state=recover(last,backup)
  if(state.warning)warning=unpack(backup)?t.fallback:t.broken
  const p=state.p
  const lock=()=>{
    if(locked)return
    locked=true
    root.inert=true
    document.body.insertAdjacentHTML('beforeend',`<aside class="conflict">${t.conflict}${button('reload',t.reload)}</aside>`)
    document.querySelector<HTMLButtonElement>('.conflict button')!.onclick=()=>location.reload()
  }
  window.addEventListener('storage',e=>{
    if((e.key===key||e.key===null)&&e.newValue!==last)lock()
  })
  function save() {
    if(locked)return
    try {
      if(localStorage.getItem(key)!==last)return lock()
      refresh(p,Date.now())
      const text=pack(p)
      localStorage.setItem(key,text)
      last=text
      localStorage.setItem(spare,text)
    }catch{warning=t.noStore}
  }
  function reset() {
    if(!consent(false,p.level))warning=t.noStore
  }
  beginSession(p.level)
  window.addEventListener('pagehide',()=>{if(!locked)endSession(p.level)})
  window.addEventListener('pageshow',e=>{if(e.persisted&&!locked)beginSession(p.level)})
  if(refresh(p,Date.now())||state.warning&&unpack(backup))save()
  return {p,save,reset,warning:()=>warning}
}
