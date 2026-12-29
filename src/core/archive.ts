import type { Save } from './save'
import { restore, initial } from './save'

// A transfer checksum detects accidental edits and truncated clipboard data.
function sum(data:string) {
  let s=2166136261
  for(let i=0;i<data.length;i++)s=Math.imul(s^data.charCodeAt(i),16777619)
  return (s>>>0).toString(36)
}
export function pack(p:Save) {
  const raw=JSON.stringify(p)
  return raw.slice(0,-1)+',"check":"'+sum(raw)+'"}'
}
export function unpack(text:string|null,legacy=true) {
  if(!text)return null
  try {
    const {check,...data}=JSON.parse(text)
    if(![1,2,3,4,5].includes(data.version))return null
    const raw=JSON.stringify(data)
    if(check!==sum(raw)&&!(legacy&&data.version<5&&check===undefined))return null
    const p=restore(raw)
    if(data.version===5&&(p.level!==data.level||p.coins!==data.coins||!!data.round!==!!p.round))return null
    return p
  }catch{return null}
}
export function recover(main:string|null,backup:string|null) {
  const p=unpack(main)
  if(p)return {p,warning:false}
  return {p:unpack(backup)??initial(),warning:!!(main||backup)}
}
export function exportCode(p:Save) {
  const data=new TextEncoder().encode(pack(p))
  let str=''
  for(const b of data)str+=String.fromCharCode(b)
  return 'JD5.'+btoa(str)
}
export function importCode(value:string) {
  const clean=value.replace(/\s/g,'')
  if(!clean.startsWith('JD5.'))return null
  try {
    const data=Uint8Array.from(atob(clean.slice(4)),c=>c.charCodeAt(0))
    return unpack(new TextDecoder().decode(data),false)
  } catch{return null}
}

export function supportCode(p:Save){
  const pets=p.land.pets.map(pet=>({...pet,name:''}))
  return exportCode({...p,land:{...p.land,pets}})
}
