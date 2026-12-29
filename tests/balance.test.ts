import { expect,it } from 'vitest'
import { syncOrders } from '../src/core/seasons'
import { stock,trade,forge } from '../src/core/market'
import { tools } from '../src/config/economy'
import { plots,rules } from '../src/config/farm'
import { orders,recipes,seeds } from '../src/config/farmGoods'
import { achievements,chores } from '../src/config/progress'
import { initial,stars,upgrade,type Save } from '../src/core/save'
import { generate } from '../src/core/levels'
import { begin,exchange,collect,selectable } from '../src/core/round'
import { buildingCount,hasFarm,construct,settle,unlocks } from '../src/core/farm'
import { bedCount,capacity,craft,deliver,pick,plant,sell,total } from '../src/core/products'
import { care,feed,milk,show } from '../src/core/pets'
import { claim,countTask,refresh } from '../src/core/tasks'

function victory(p:Save,now:number){
  const r=begin(generate(p.level),p,selectable(p))
  p.land.turn=0
  for(const pair of r.level.solution){
    const step=exchange(r,pair)
    if(step?.steps[0].combo)countTask(p,'combo')
  }
  expect(collect(p,r,now)).not.toBeNull()
}

function order(p:Save) {
  for(const [slot,id] of p.land.orders.entries()){
    for(const [i,count] of orders[id].needs) {
      const recipe=recipes.findIndex(r=>r.output===i)
      if(recipe<0||p.land.supply[i]>=count)continue
      if(recipes[recipe].materials.some(([k])=>k===13)&&!p.land.supply[13])craft(p,0)
      craft(p,recipe)
    }
    if(deliver(p,slot))return
  }
  deliver(p,0,true)
}

function visitYard(p:Save,now:number,clock:number) {
  const s=p.land
  // Make room for ripe produce. Never invent ingredients or reset a timer.
  for(let k=0;k<8&&total(p)>capacity(p)-12;k++){
    const item=s.supply.indexOf(Math.max(...s.supply))
    if(!sell(p,item,now))break
  }
  for(let i=0;i<bedCount(p);i++)pick(p,i,now)
  for(let i=0;i<s.pets.length;i++)milk(p,i,now)
  order(p)
  for(let i=0;i<s.pets.length;i++){
    if(feed(p,i,now))care(p,i,'brush',now)
  }
  show(p,0,now)
  const chosen=new Set<number>()
  for(let i=0;i<bedCount(p);i++){
    const need=seeds.map((_,k)=>k).filter(k=>!chosen.has(k)).sort((a,b)=>s.supply[a]-s.supply[b])
    const crop=need[0]
    if(s.supply[crop]<6&&plant(p,i,crop,now))chosen.add(crop)
  }
  if(clock===0)care(p,0,'request',now)
}

function simulate(days:number,perDay:number) {
  const p=initial(),cash=p.coins
  const income={levels:0,farm:0,awards:0},spend={build:0,shop:0}
  const milestones=[]
  let full=0,after=0,redeemed=0,made=0
  const marathon=days===90
  let moves=0
  function book(label:keyof typeof income,action:()=>void) {
    const before=p.coins
    action()
    income[label]+=p.coins-before
  }
  for(let d=1;d<=days;d++){
    for(let clock=0;clock<perDay+(marathon&&d%3===0?1:0);clock++){
      const now=(20000+d)*rules.day+(7+clock*3)*3600000
      refresh(p,now)
      book('levels',()=>victory(p,now))
      moves++
      book('farm',()=>{
        settle(p,now)
        unlocks(p)
        syncOrders(p)
        if(hasFarm(p))visitYard(p,now,clock)
      })
      book('awards',()=>{
        claim(p,'gift',0)
        chores.forEach((_,i)=>claim(p,'daily',i))
        achievements.forEach((_,i)=>claim(p,'award',i))
      })
      const before=p.coins
      const list=plots.map((_,i)=>i).sort((a,b)=>p.farm[a]-p.farm[b])
      for(const i of list)if(construct(p,i,now))break
      spend.build+=before-p.coins
      if(clock===perDay-1&&p.coins>500){
        const money=p.coins
        upgrade(p,tools[(d-1)%tools.length])
        spend.shop+=money-p.coins
      }
      if(marathon){
        const canSpend=buildingCount(p)===plots.length*3
        if(canSpend&&!full)full=moves
        if(canSpend){
          const money=p.coins
          for(const id of stock(now).slice(0,2))trade(p,'buy',id,now)
          if(forge(p,d%3))made++
          while(p.coins>950&&trade(p,'donate',moves%3,now)){}
          after+=money-p.coins
          spend.shop+=money-p.coins
        }
        book('awards',()=>{while(trade(p,'claimstar',p.shop.steps,now))if(canSpend)redeemed++})
      }
      expect(p.coins).toBeGreaterThanOrEqual(0)
      expect(total(p)).toBeLessThanOrEqual(capacity(p))
      expect(p.land.supply.every(n=>n>=0)).toBe(true)
    }
    const {levels,farm,awards}=income
    if([1,7,14,21,days].includes(d))milestones.push({
      days:d,levels,farm,awards,orders:p.land.delivered,stages:buildingCount(p),wallet:p.coins,
      share:Math.round(1000*levels/(levels+farm))/10
    })
  }
  expect(p.coins).toBe(cash+income.levels+income.farm+income.awards-spend.build-spend.shop)
  expect(p.level).toBe(moves+1)
  return {milestones,spend,full,after,redeemed,made,stars:stars(p),harvests:p.land.harvests,builds:p.land.work.length}
}

const days=import.meta.env.MODE==='balance'?30:3
it(`проходит поляны и ведёт хозяйство ${days} дней с учётом каждой монеты`,()=>{
  const run=simulate(days,5)
  console.log(JSON.stringify(run))
  expect(run.harvests).toBeGreaterThan(0)
  expect(run.milestones.at(-1)!.orders).toBeGreaterThan(0)
  if(days===30)for(const row of run.milestones.slice(1)){
    expect(row.share).toBeGreaterThanOrEqual(70)
    expect(row.share).toBeLessThanOrEqual(80)
  }
},90_000)

it('90 дней и 300 полян с расходами после полной застройки',()=>{
  const run=simulate(90,3)
  console.log(JSON.stringify(run))
  expect(run.full).toBeGreaterThan(0)
  expect(run.full).toBeLessThan(300)
  expect(run.after).toBeGreaterThan(10000)
  expect(run.redeemed).toBeGreaterThan(0)
  expect(run.made).toBeGreaterThan(0)
  expect(run.milestones.at(-1)!.wallet).toBeLessThan(6500)
},90000)
