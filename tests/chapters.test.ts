import {expect,it} from 'vitest'
import {chapterRule,eliteAt,sentinels,themes} from '../src/config/chapters'
import {lessonsAt} from '../src/config/levelTemplates'
import {generate,candidate} from '../src/core/levels'
import {template} from '../src/core/templates'
import {initial} from '../src/core/save'
import {begin,exchange} from '../src/core/round'
import {pack,unpack} from '../src/core/archive'
import {tickHazards} from '../src/core/hazards'

it('не дублирует соседние темы и вводит только одну новинку',()=>{
  const seen=new Set<string>(),riddles=new Set<string>()
  for(let n=11;n<=10000;n++){
    const t=template(n,n,19)
    if(n>60&&n%30===1)expect(chapterRule(n)).not.toBe(chapterRule(n-1))
    const elite=eliteAt(n),puzzle=n%10===5
    if(puzzle)riddles.add(t.id)
    const fresh=[t.theme>=0?'theme'+t.theme:null,t.boss?'boss'+t.boss:null,elite?'elite'+elite:null,
      puzzle?t.id:null,lessonsAt[n]].filter((x):x is string=>!!x&&!seen.has(x))
    if(fresh.length>1)throw Error('Несколько новинок '+n)
    fresh.forEach(v=>seen.add(v))
  }
  expect(riddles.size).toBe(10)
  expect([...seen].filter(k=>k.startsWith('theme'))).toHaveLength(themes.length)
  expect(new Set(sentinels.map(k=>k.order.join()))).toHaveLength(3)
})
it('включает ливень, элиту и отдельные правила стражей',()=>{
  const b=generate(91).board
  const before=b.field!.blocks.filter(v=>v?.kind==='mud').length
  for(let j=0;j<3;j++)tickHazards(b,new Set())
  expect(b.field!.blocks.filter(v=>v?.kind==='mud')).toHaveLength(before+1)
  for(const n of [68,78,88])expect(generate(n).board.field?.blocks.some(v=>v?.elite)).toBe(true)
  expect([60,80,100].map(n=>generate(n).design.boss)).toEqual([0,1,2])
})
it('продолжает старую партию даже после смены шаблона',()=>{
  const p=initial()
  p.level=150
  for(const n of [61,65,80,91,92,133]){
    let salt=0,l
    do{l=candidate(n,false,salt++,true)}while(!l)
    const r=p.round=begin(l,p)
    exchange(r,l.solution[0])
    const raw=JSON.parse(JSON.stringify(p))
    delete raw.round.level.design.revision
    delete raw.round.board.field.theme
    expect(unpack(pack(raw))?.round?.level.solution).toEqual(l.solution)
  }
})
