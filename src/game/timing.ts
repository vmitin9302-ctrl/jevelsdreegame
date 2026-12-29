import { feel as f } from '../config/feel'
import { col,row,type Pair } from '../core/board'
import type { Step } from '../core/play'

const extra=f.stop+f.slowTime*(1-f.slow)
export function timings(steps:Step[],pair:Pair|null){
  let slowed=false
  const waves=steps.map((s,i)=>{
    const strength=s.combo||s.chain>=3?2:s.removed.length>=5||s.activated.length||s.created.length?1:0
    const slow=!slowed&&strength>0
    slowed ||= slow
    const origin=s.activated[0]??(i===0&&pair?pair[1]:s.removed[0]??s.damaged[0]??0)
    const delays=s.removed.map(j=>Math.min(f.spread,f.delay*(Math.abs(col(j)-col(origin))+Math.abs(row(j)-row(origin)))))
    const spread=s.combo?f.fan:Math.max(0,...delays)
    const lead=s.converted?f.convert+f.fan:s.target!==undefined?f.convert:0
    const length=lead+f.anticipate+f.pop+spread+f.fall+(slow?extra:0)
    return {lead,origin,delays,strength,slow,length,rate:1,spread}
  })
  const budget=(steps.some(s=>s.combo)?f.comboLimit:f.chainLimit)-(pair?f.exchange:0)
  const first=waves.slice(0,2).reduce((n,v)=>n+v.length,0)
  // The first two waves have the same tempo. Spend the remaining budget on the tail.
  const common=Math.max(1,first/(waves.length>2?budget*.81:budget))
  const tail=waves.slice(2).reduce((n,v)=>n+v.length,0)
  const late=Math.max(common*f.acceleration,tail/(budget-first/common||1))
  for(let i=0;i<waves.length;i++)waves[i].rate=i<2?common:late
  return waves
}
export type Wave=ReturnType<typeof timings>[number]

export function phase(elapsed:number,slow:boolean){
  if(!slow||elapsed<f.anticipate)return elapsed
  const t=elapsed-f.anticipate-f.stop
  return f.anticipate+Math.max(0,t>f.slowTime?t-f.slowTime*(1-f.slow):t*f.slow)
}
export const unit=(x:number)=>Math.min(1,Math.max(0,x))
export const eased=(t:number)=>t*t*(3-2*t)
export function fall(t:number){
  return t<.78?(t/.78)**2:1+f.bounce*Math.sin((t-.78)*Math.PI/.22)
}
