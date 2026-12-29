import { journey } from '../config/progress'
import { words as t } from '../content/ru'
import { pack,recover,unpack } from '../core/archive'
import { refresh } from '../core/tasks'
import { button } from './components'

const key='jevels.dree', spare=key+'.backup', journal=key+'.events'
type Event={at:number;name:string;level:number;value:number}
export function journalEntry(name:string,level:number,value=0) {
  try {
    const entries:Event[]=JSON.parse(localStorage.getItem(journal)??'[]')
    entries.push({at:Date.now(),name,level,value})
    localStorage.setItem(journal,JSON.stringify(entries.slice(-journey.events)))
  }catch { /* A full device must not interrupt a game. */ }
}
export function exportLog() {
  const a=document.createElement('a')
  let events='[]'
  try { events=localStorage.getItem(journal)??events } catch { return false }
  a.href=URL.createObjectURL(new Blob([events],{type:'application/json'}))
  a.download='jevels-dree.json'
  a.click()
  window.setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  return true
}
export function vault(root:HTMLElement) {
  let last:string|null=null,backup:string|null=null,warning='',locked=false
  try { last=localStorage.getItem(key);backup=localStorage.getItem(spare) }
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
    try { localStorage.removeItem(journal) } catch { warning=t.noStore }
  }
  const started=Date.now()
  window.addEventListener('pagehide',()=>{
    if(!locked)journalEntry('session',p.level,Math.round((Date.now()-started)/1000))
  })
  if(refresh(p,Date.now())||state.warning&&unpack(backup))save()
  return {p,save,reset,warning:()=>warning}
}
