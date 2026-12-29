import { expect,it } from 'vitest'
import { Apple,Bomb,Column,Row,Rainbow,color,fresh,kind,type Board,type Pair } from '../src/core/board'
import { generate } from '../src/core/levels'
import { matches } from '../src/core/matches'
import { majority,play } from '../src/core/play'
import { begin,exchange,status } from '../src/core/round'
import { block,terrain } from '../src/core/terrain'
import { training } from '../src/core/school'
import { scoring } from '../src/config/tuning'

function field():Board{
  const b=fresh(310)
  b.tiles=b.tiles.map((_,j)=>(j%8+2*Math.floor(j/8))%6)
  return b
}
it.each([[19,27],[27,19]])('пять в ряд после обмена %i → %i', (a,b)=>{
  const {r}=training(2)
  const s=play(r.board,[a,b])!.steps[0]
  expect(s.created).toEqual([27])
  expect(kind(s.after[s.origins.indexOf(27)])).toBe(Rainbow)
})
it('шесть в столбец дают Радугу на перенесённом камне',()=>{
  const b=field()
  for(const i of [7,15,31,39,47,22])b.tiles[i]=4
  b.tiles[23]=3
  const move=play(b,[22,23])!.steps[0]
  expect(move.created).toContain(23)
  expect(move.after[move.origins.indexOf(23)]).toBe(44)
})
it('тап учитывает видимые спецфигуры, игнорирует скрытые и разрешает ничью',()=>{
  const b=field()
  b.tiles=b.tiles.map((_,i)=>i%2)
  b.tiles[0]=40
  b.tiles[4]=Apple
  b.tiles[63]=10
  expect(majority(b)).toBe(0)
  b.field=terrain('keys',312)
  block(b.field,2,'rock')
  expect(majority(b)).toBe(1)
  expect(play(b,[2,2])).toBeNull()
  expect(play(b,[1,1])).toBeNull()
  block(b.field,0,'chain')
  expect(play(b,[0,0])).toBeNull()
})
it('тап списывает ход, один раз двигает ловушку и запускает спецфигуру того же цвета',()=>{
  const r=begin(generate(1)),b=r.board=field(),turns=r.turns
  b.field=terrain('keys',341)
  b.tiles[63]=41
  const c=majority(b),site=b.tiles.indexOf(c)
  b.tiles[site]=30+c
  const source=structuredClone(b)
  const out=exchange(r,[63,63])!
  expect(r.turns).toBe(turns-1)
  expect(out.board.field!.turn).toBe(1)
  expect(out.steps[0].target).toBe(c)
  expect(out.steps[0].activated).toEqual(expect.arrayContaining([63,site]))
  expect(out.quest).toBeGreaterThanOrEqual(2)
  expect(source).toEqual(b)
  expect(play(source,[63,63])).toEqual(out)
})
it.each([12,22,32])('превращает и активирует все, включая исходную фигуру %i и края',other=>{
  const b=field()
  b.tiles[0]=40;b.tiles[1]=other;b.tiles[7]=32;b.tiles[63]=2
  const input=structuredClone(b)
  const result=play(b,[0,1])!,s=result.steps[0]
  const indices=s.previous!.flatMap((v,i)=>color(v)===2?[i]:[])
  expect(indices).toEqual(expect.arrayContaining([0,7,63]))
  expect(s.converted).toEqual(indices)
  expect(s.created).toEqual([])
  for(const [n,i] of indices.entries()){
    const k=other===32?Bomb:n%2?Column:Row
    expect(kind(s.tiles[i])).toBe(k)
    expect(s.activated.filter(j=>j===i)).toHaveLength(1)
    expect(s.removed).toContain(i)
  }
  expect(b).toEqual(input)
  expect(play(b,[0,1])).toEqual(result)
  expect(result.steps.length).toBeLessThan(scoring.maxCascades)
  expect(matches(result.board.tiles).clear.size).toBe(0)
})
it('двойная радуга очищает все позиции и наносит один удар по слоям',()=>{
  const b=field()
  b.field=terrain('lights',345)
  b.tiles[62]=40;b.tiles[63]=43
  block(b.field,0,'rock',2);block(b.field,2,'seal',2);block(b.field,60,'mud',2)
  b.ice[7]=2
  const out=play(b,[62,63])!,s=out.steps[0]
  expect(s.combo).toBe('prism')
  expect(s.damaged).toEqual([0,2,60])
  expect(new Set([...s.damaged,...s.removed]).size).toBe(64)
  const next=out.steps[1]??out.board
  for(const i of [0,2,60])expect(next.field!.blocks[i]?.hp).toBe(1)
  expect(next.ice[7]).toBe(1)
  expect(out.quest).toBeGreaterThan(0)
})
it('при обмене выбран цвет соседа, открытые цепи учитываются, скрытые камни и яблоко остаются',()=>{
  const b=field()
  b.field=terrain('normal',41)
  b.tiles[0]=43;b.tiles[1]=b.tiles[3]=b.tiles[5]=4;b.tiles[9]=Apple
  block(b.field,3,'grass')
  block(b.field,5,'chain')
  b.tiles[63]=14
  const s=play(b,[0,1])!.steps[0]
  expect(s.target).toBe(4)
  expect(s.activated).toContain(63)
  expect(s.damaged).toContain(5)
  expect(s.removed).not.toContain(3)
  expect(s.removed).not.toContain(9)
})
it('последний ход проверяет цель после падения и каскада',()=>{
  const {r,pair}=training(6)
  const out=play(r.board,pair as Pair)!
  expect(out.steps.length).toBeGreaterThan(1)
  r.level.goal='score'
  r.level.amount=out.points
  r.turns=1
  exchange(r,pair)
  expect(status(r)).toBe('won')
  expect(r.points).toBe(out.points)
})
