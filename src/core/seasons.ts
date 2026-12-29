import { seasons as c,seasonList } from '../config/seasons'
import { rules,zones } from '../config/farm'
import { orders,recipes } from '../config/farmGoods'
import { mergeFields } from './homestead'
import type { Save } from './save'

export const season=(now:number)=>seasonList[Math.floor((now/rules.day+3)/c.days)%seasonList.length]
export const gardenState=()=>({day:-1,visits:0,layout:Array<number>(zones.length*c.slots).fill(-1),spec:[0,0]})
export function readGarden(v:ReturnType<typeof gardenState>|undefined){
  const s=mergeFields(gardenState(),v)
  s.layout=s.layout.map((_,i)=>Number.isInteger(v?.layout?.[i])&&v!.layout[i]>=0&&v!.layout[i]<6?v!.layout[i]:-1)
  s.spec=s.spec.map((_,i)=>[1,2].includes(v?.spec?.[i]??0)?v!.spec[i]:0)
  return s
}
export function assistBuild(p:Save,now:number){
  const g=p.garden,d=Math.floor(now/rules.day)
  if(g.day<d){g.day=d;g.visits=0}
  const job=p.land.work.filter(w=>w.end>now&&w.start<=now).sort((a,b)=>b.end-a.end)[0]
  if(g.visits>=c.cap||!job||d<g.day)return 0
  const delta=Math.floor((job.end-now)*c.boost/100)
  if(delta>0){g.visits++;job.end-=delta}
  return delta
}
export const designsFor=(p:Save,now:number)=>[...new Set([0,1,season(now).decor,...p.shop.owned.filter(n=>n<6)])]
export function arrange(p:Save,slot:number,item:number,now:number){
  if(!Number.isInteger(slot)||slot<0||slot>=c.slots||item!==-1&&!designsFor(p,now).includes(item))return false
  const start=p.land.zone*c.slots,slots=p.garden.layout
  const prev=slots.slice(start,start+c.slots).indexOf(item)
  if(item!==-1&&prev>=0)slots[start+prev]=slots[start+slot]
  slots[start+slot]=item
  return true
}
export const specialization=(p:Save,station:number)=>p.garden.spec[c.stations.indexOf(station)]
export function specialize(p:Save,station:number,k:number){
  const index=c.stations.indexOf(station)
  const before=p.garden.spec[index],cost=before?c.switchCost:0
  if(index<0||p.farm[station]!==3||k===before||![1,2].includes(k)||p.coins<cost)return false
  p.coins-=cost
  p.garden.spec[index]=k
  return true
}
export const saleBonus=(p:Save,item:number)=>specialization(p,recipes.find(r=>r.output===item)?.station??-1)===1?c.premium:0
export function syncOrders(p:Save){
  const s=p.land,limit=rules.seats+Math.max(0,p.farm[3]-1)
  const changed=s.orders.length!==limit
  s.orders=s.orders.slice(0,limit)
  while(s.orders.length<limit){
    const id=orders.findIndex((o,i)=>!s.orders.includes(i)&&(o.station===undefined||p.farm[o.station]>=(o.rank??1)))
    if(id<0)break
    s.orders.push(id)
  }
  return changed
}
