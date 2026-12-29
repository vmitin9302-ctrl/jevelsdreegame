import { expect,it } from 'vitest'
import { obstacles,sources,matrix } from '../src/config/obstacles'
import { traps,hazardRules } from '../src/config/traps'
import { mechanics,paths } from '../src/config/mechanics'
import { lessonsAt,puzzles,phaseTargets } from '../src/config/levelTemplates'
import { fresh,moves,legal,copyBoard,shuffle,Apple,Row,kind,Rainbow } from '../src/core/board'
import { generate,cleared,layout,solve } from '../src/core/levels'
import { damage,block,impact,terrain,masked,type Wave } from '../src/core/terrain'
import { telegraph,tickHazards,trap } from '../src/core/hazards'
import { play,hammer } from '../src/core/play'
import { begin,collect,exchange,status } from '../src/core/round'
import { matches } from '../src/core/matches'
import { initial } from '../src/core/save'

const wave=(cells:number[],active:number[]=[]):Wave=>({
  ordinary:new Set(cells),clear:new Set(cells),activated:new Set(active),shots:new Set(),hammer:new Set()
})
it.each(obstacles)('матрица источников и слоёв · %s',kind=>{
  for(const source of sources) {
    const f=terrain('normal',3)
    block(f,2,kind,2)
    const hit=damage(f,2,new Set([source]))
    expect(Number(hit)).toBe(matrix[kind].damage[source])
    expect(f.blocks[2]?.hp).toBe(2-matrix[kind].damage[source])
    expect(matrix[kind].damage.mix).toBe(0)
  }
})
it('трава неподвижна, несколько соседей за волну дают один удар, второй освобождает',()=>{
  const b=fresh(2), f=terrain('normal',1)
  b.field=f
  block(f,9,'grass')
  expect(legal(b,9,10)).toBe(false)
  expect(masked(b.tiles,f)[9]).toBe(-1)
  const c=shuffle(b)
  expect(c.tiles[9]).toBe(b.tiles[9])
  expect(c.field).toEqual(f)
  expect(impact(f,wave([8,10,1,17]))).toEqual([9])
  expect(f.blocks[9]?.hp).toBe(1)
  impact(f,wave([0,2]))
  expect(f.blocks[9]?.hp).toBe(1)
  impact(f,wave([10]))
  expect(f.blocks[9]).toBeNull()
})
it('замок, молот, заблокированная гравитация и заряд по цепи',()=>{
  const b=fresh(12),f=terrain('normal',7)
  b.field=f
  block(f,11,'seal')
  const first=wave([11,10],[10,12])
  first.shots.add('line')
  impact(f,first)
  expect(f.blocks[11]?.hp).toBe(1)
  expect(f.coins).toBe(0)
  impact(f,wave([12],[12]))
  expect(f.coins).toBeGreaterThan(0)
  block(f,10,'rock')
  expect(hammer(b,10,0)!.board.field!.blocks[10]).toBeNull()
  block(f,41,'chain')
  const r=hammer(b,49,0)!
  expect(r.steps[0].origins[41]).toBe(41)
})
it.each(traps)('ловушка видима за ход и зависит только от команд · %s',kind=>{
  const make=()=>{
    const b=fresh(7),f=terrain('normal',81)
    b.field=f
    if(kind==='spread')block(f,27,'grass')
    trap(f,kind,27)
    telegraph(b)
    for(let n=1;n<hazardRules[kind].period;n++)expect(tickHazards(b,new Set())).toEqual([])
    expect(f.hazard?.left).toBe(1)
    const forecast=f.hazard!.aim.slice()
    expect(forecast.length).toBeGreaterThan(0)
    const changed=tickHazards(b,new Set())
    expect(changed).toEqual(forecast)
    if(kind==='spread')expect(f.blocks.filter(Boolean)).toHaveLength(2)
    if(kind==='fuse')expect(f.blocks.filter(x=>x?.kind==='rock')).toHaveLength(4)
    return b
  }
  expect(make()).toEqual(make())
})
it('сначала нейтрализация, потом тик, молот не тратит ход',()=>{
  const board=fresh(32),f=terrain('normal',3)
  board.field=f
  const pair=moves(board)[0]
  const hit=play(board,pair)!.steps[0].removed[0]
  trap(f,'fuse',hit)
  f.hazard!.left=1
  telegraph(board)
  const r=play(board,pair)!
  expect(r.board.field!.hazard).toBeUndefined()
  expect(r.changed).toEqual([])
  expect(r.board.field!.turn).toBe(1)
  trap(f,'frog',11)
  const m=hammer(board,11,0)!
  expect(m.board.field!.hazard).toBeUndefined()
  expect(m.board.field!.turn).toBe(0)
})
it('механики меняют только заданные пути, двойная цель требует расчистки',()=>{
  for(const k of mechanics) {
    if(k==='dual')continue
    const b=fresh(123),f=terrain('normal',1)
    b.field=f
    f.motion=[k]
    f.turn=2
    const old=copyBoard(b)
    const [a,z]=paths[k]
    expect(tickHazards(b,new Set([a]))).toContain(a)
    expect(b.tiles[k==='belt'?a+1:z]).toBe(old.tiles[a])
  }
  const l=generate(96)
  expect(l.design.quest).toBe('dual')
  expect(cleared(l,l.board,l.amount)).toBe(false)
})
it('гнёзда засчитывают доставку, перемешивание оставляет слои и спецфигуры',()=>{
  const b=fresh(112)
  b.field=terrain('normal',92)
  b.tiles[49]=Apple
  block(b.field,57,'nest')
  b.tiles[35]=Row*10+2
  const after=shuffle(b)
  expect(after.tiles).toContain(12)
  expect(after.field).toEqual(b.field)
  expect(hammer(b,57,0)!.apples).toBe(1)
})
it('одна спецфигура на пересечении с приоритетом пятёрки и обмена',()=>{
  const b=fresh(12,5)
  for(const i of [24,25,26,27,28,18,34])b.tiles[i]=5
  const hits=matches(b.tiles,[25])
  expect(hits.spawn.size).toBe(1)
  expect(kind(hits.spawn.get(25)!)).toBe(Rainbow)
})
it('пять загадок, три фазы, все уроки, регенерация и медаль за главу',()=>{
  const observed=new Set<string>()
  for(const n of [15,25,35,45,55,20,...Object.keys(lessonsAt).map(Number)]) {
    const l=generate(n),r=begin(l)
    observed.add(l.design.quest)
    for(const pair of l.solution)expect(exchange(r,pair)).not.toBeNull()
    expect(status(r)).toBe('won')
    if(n===20)expect(r.board.field?.done).toBe(phaseTargets.length)
  }
  expect(puzzles.every(v=>observed.has(v))).toBe(true)
  const n=Array.from({length:100},(_,i)=>i+1).find(i=>generate(i).salt>0)!
  expect(solve(layout(n,0))).toBeNull()
  expect(solve(layout(n,0),true)).toBeNull()
  const p=initial(),l=generate(30,true)
  for(let i=0;i<2;i++) {
    const r=begin(l,p)
    for(const pair of l.solution)exchange(r,pair)
    expect(collect(p,r)!.coins>0).toBe(i===0)
  }
})
