import {freshMetrics,record,report,type Kind} from '../core/metrics'

const key='jevels.dree.stats'
let started=0
function read(){
  const m=JSON.parse(localStorage.getItem(key)??'null') as ReturnType<typeof freshMetrics>|null
  return m?.format==='JD-local-1'&&Number.isSafeInteger(m.since)&&Array.isArray(m.events)?m:null
}
export function optedIn(){
  try{return !!read()}catch{return false}
}
export function journalEntry(name:Kind,level:number,value=0){
  try{
    const m=read()
    if(!m)return
    record(m,Date.now(),name,level,value)
    localStorage.setItem(key,JSON.stringify(m))
  }catch{ /* Storage pressure must not block a move. */ }
}
export function beginSession(level:number){
  if(!optedIn())return
  started=Date.now()
  journalEntry('session',level)
}
export function endSession(level:number){
  if(started)journalEntry('end',level,Math.max(0,Math.round((Date.now()-started)/1000)))
  started=0
}
export function consent(allow:boolean,level:number){
  try{
    if(allow){
      localStorage.setItem(key,JSON.stringify(freshMetrics(Date.now())))
      beginSession(level)
    }else{
      started=0
      localStorage.removeItem(key)
    }
    return true
  }catch{return false}
}
export function exportLog(){
  try{
    const m=read()
    if(!m)return false
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(report(m),null,2)],{type:'application/json'}))
    a.download='jevels-dree.json'
    a.click()
    window.setTimeout(()=>URL.revokeObjectURL(a.href),1000)
    return true
  }catch{return false}
}
