import { plots, rules } from '../config/farm'
import { species, animalRules as a } from '../config/breeds'
import { items } from '../config/farmGoods'
import { bonding } from '../config/friendship'

export type Work = { site:number; start:number; end:number; paid:number }
export type Bed = { crop:number; seasonal?:boolean; end:number; delay:number; roll:number }
export function companion() {
  return {
    breed:0, name:'', love:0, mood:bonding.mood, cleaned:0, attention:0,
    outfit:[-1,-1,-1], request:0, end:0, delay:0, roll:0, reward:0, bonus:0
  }
}
export type Pet = ReturnType<typeof companion>
export function homestead() {
  return {
    zone:0, visited:[] as number[], trials:[] as number[], styles:plots.map(()=>0), work:[] as Work[],
    supply:items.map((_,i)=>a.starter.includes(i)?rules.initialFeed:0),
    beds:Array.from<Bed|null>({length:rules.plotCount}).fill(null),
    pets:species.map(companion), guests:[] as number[], visit:-1, guestDay:-1,
    fairDay:-1, prize:false, orders:[0,1,2], delivered:0, turn:0, harvests:0,
    free:true, adopted:false, gifted:-1,
    seed:81947, soldDay:-1, sales:0, designs:[] as string[], opened:[] as number[]
  }
}
export type Land=ReturnType<typeof homestead>

// Decode new fields against the default shape. Untrusted values never supply object keys.
export function mergeFields<T extends object>(base:T, saved:unknown):T {
  if (!saved || typeof saved!=='object') return base
  for (const key of Object.keys(base) as (keyof T)[]) {
    const v=(saved as T)[key], old=base[key]
    if (typeof old==='boolean' && typeof v==='boolean' ||
      typeof old==='number' && Number.isSafeInteger(v) && Number(v)>=-1) base[key]=v
  }
  return base
}
const valid=(n:unknown,max=Number.MAX_SAFE_INTEGER,min=0):n is number=>
  typeof n==='number' && Number.isSafeInteger(n) && n>=min && n<=max
const nums=(a:unknown,max:number)=>Array.isArray(a)?a.filter(n=>valid(n,max)):[]
export const safeName=(name:string)=>name.replace(/[^\p{L}\p{N} -]/gu,'').trim().slice(0,a.nameLength)
export function reviveLand(input:Partial<Land>|undefined) {
  const s=mergeFields(homestead(),input)
  if (!input) return s
  if (!valid(s.zone,6)) s.zone=0
  s.styles=s.styles.map((_,i)=>valid(input.styles?.[i],2)?input.styles![i]:0)
  s.supply=s.supply.map((v,i)=>valid(input.supply?.[i],9999)?input.supply![i]:v)
  for(const key of ['visited','guests','opened','trials'] as const) s[key]=nums(input[key],Number.MAX_SAFE_INTEGER)
  if(Array.isArray(input.designs)) s.designs=input.designs.filter(x=>typeof x==='string' && /^\d+-\d$/.test(x))
  const tickets=nums(input.orders,18)
  if(tickets.length>=rules.seats&&tickets.length<=rules.seats+2) s.orders=tickets
  if(Array.isArray(input.work)) for(const w of input.work.slice(0,2)) {
    if(w && valid(w.site,plots.length-1) && valid(w.start) && valid(w.end) && valid(w.paid) &&
      w.end>w.start && !s.work.some(j=>j.site===w.site)) s.work.push(w)
  }
  s.beds=s.beds.map((_,i)=>{
    const b=input.beds?.[i]
    return b && valid(b.crop,6) && valid(b.delay,1e7,1) && valid(b.end) && valid(b.roll,99)?b:null
  })
  s.pets=s.pets.map((p,i)=>{
    const raw=input.pets?.[i]
    if(!raw) return p
    mergeFields(p,raw)
    if(!valid(p.breed,species[i].count-1)) p.breed=0
    if(typeof raw.name==='string') p.name=safeName(raw.name)
    p.outfit=p.outfit.map((_,slot)=>valid(raw.outfit?.[slot],7,-1)?raw.outfit[slot]:-1)
    return p
  })
  return s
}
