import {it,expect} from 'vitest'
import {nursery as c} from '../src/config/nursery'
import {breed,register,tend,tricks,summon} from '../src/core/nursery'
import {feed,care,show} from '../src/core/pets'
import {begin,exchange,status} from '../src/core/round'
import {generate,choice} from '../src/core/levels'
import {initial,restore} from '../src/core/save'
const ready=()=>{
  const p=initial()
  p.farm.fill(3);p.level=350;p.coins=900;p.land.supply.fill(2)
  return p
}
it('питомник проверяет обоих родителей, вместимость и таймеры',()=>{
  const p=ready(),now=9999999,f=p.kennel.families[0]
  expect(breed(p,0,now)).toBe(false)
  p.land.pets[0].love=12
  tend(p,0,'invite',0,now)
  expect(breed(p,0,now)).toBe(false)
  for(let i=0;i<4;i++)tend(p,0,'bond',0,now)
  p.farm[5]=2
  expect(breed(p,0,now)).toBe(false)
  p.farm[5]=3
  const twin=restore(JSON.stringify(p))
  expect(breed(p,0,now)).toBe(true)
  breed(twin,0,now)
  expect(twin.kennel).toEqual(p.kennel)
  expect([0,1]).toContain(f.trait)
  expect(breed(p,0,now)).toBe(false)
  expect(tend(p,0,'grow',0,f.grown-1)).toBe(false)
  expect(tend(p,0,'grow',0,f.grown)).toBe(true)
  for(let seed=1;seed<500;seed++){
    const q=ready(),a=q.kennel.families[0]
    q.land.seed=seed;a.partner=1;a.affection=q.land.pets[0].love=10
    breed(q,0,now)
    if(!a.rare)continue
    expect(register(q,a.arrival-1)).toBe(false)
    expect(register(q,a.arrival)).toBe(true)
    return
  }
  throw Error('Нет редкой породы')
})
it('трюки дают очки на выставке, прогулка имеет срок, корм возвращает заряд',()=>{
  const p=ready(),now=1000000,i=8
  const before=show(ready(),i,now)
  for(let j=0;j<6;j++)care(p,i,'play',now)
  expect(tricks(p,i)).toBe(3)
  expect(show(p,i,now)).toBeGreaterThan(before)
  expect(tend(p,i,'walk',0,now)).toBe(true)
  expect(tend(p,i,'walk',0,now+10)).toBe(false)
  expect(tend(p,i,'walk',0,now+c.walk)).toBe(true)
  tend(p,i,'guide',0,now)
  const l=generate(73),r=begin(l,p)
  expect(summon(p,r,now)).toBe(true)
  expect(summon(p,r,now+c.rest)).toBe(false)
  const second=begin(l,p)
  expect(summon(p,second,now)).toBe(false)
  expect(feed(p,i,now)).toBe(true)
  expect(summon(p,second,now)).toBe(true)
  tend(p,i,'guide',0,now)
  expect(summon(p,begin(l,p),now+c.rest)).toBe(false)
})
it('бот сравнивает три стратегии на одинаковых полях',()=>{
  const length=import.meta.env.MODE==='balance'?300:15
  const clear=[new Set<number>(),new Set<number>(),new Set<number>()]
  const results=[-1,7,8].map((id,mode)=>{
    const p=ready()
    p.kennel.helper=id
    let turns=0,wins=0
    for(let n=1;n<=length;n++){
      const l=generate(n),r=begin(l,p,[])
      const before=r.turns
      if(id===8)expect(summon(p,r,n*c.rest)).toBe(true)
      expect(r.turns-before).toBe(id===8?1:0)
      while(status(r)==='active'){
        if(id===7&&r.turns===1)expect(summon(p,r,n*c.rest)).toBe(true)
        const action=choice(l,r.board,l.amount-r.progress)
        if(!action)throw Error('Нет хода '+n)
        exchange(r,action.pair)
        turns++
      }
      if(status(r)==='won'){wins++;clear[mode].add(n)}
    }
    return {id,turns,wins}
  })
  const unique=[1,2].map(i=>[...clear[i]].filter(n=>!clear[3-i].has(n)))
  console.log(JSON.stringify({results,unique}))
  expect(results[2].wins).toBeGreaterThanOrEqual(results[0].wins)
  expect(results[1].wins).toBeGreaterThan(length*.45)
},90000)
