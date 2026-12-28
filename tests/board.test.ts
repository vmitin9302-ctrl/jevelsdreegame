import { expect, it } from 'vitest'
import { Apple, Bomb, Column, Rainbow, Row, color, fresh, kind, legal, moves, shuffle } from '../src/core/board'
import { play, hammer } from '../src/core/play'
import { matches } from '../src/core/matches'
import { cells, scoring } from '../src/config/tuning'

const pattern = () => Array.from({ length: cells }, (_,i) => (i % 8 + 2*Math.floor(i/8)) % 5)

it('не меняет поле при отказе и не переносит ход через край', () => {
  const b = fresh(46)
  const original = structuredClone(b)
  expect(legal(b.tiles,7,8)).toBe(false)
  expect(play(b,[0,63])).toBeNull()
  expect(play(b,[-1,0])).toBeNull()
  const bad = b.tiles.findIndex((_,i) => i%8 < 7 && !legal(b.tiles,i,i+1))
  expect(play(b,[bad,bad+1])).toBeNull()
  expect(b).toEqual(original)
})

it.each([
  [[0,1,2,3],Row], [[1,9,17,25],Column], [[1,9,17,18,19],Bomb],
  [[8,9,10,17,25],Bomb], [[0,1,2,3,4],Rainbow]
] as const)('правильно создаёт фигуру %j', (indices,shape) => {
  const t = pattern()
  for (const i of indices) t[i] = 5
  const m = matches(t)
  expect(m.clear.size).toBe(indices.length)
  expect([...m.spawn.values()]).toEqual([shape*10+5])
})

it.each([
  [10,20,'cross',15], [10,31,'sweep',39], [31,32,'blast',25],
  [40,12,'stripes',0], [41,32,'mines',0], [40,40,'prism',64]
] as const)('комбинация %i + %i', (x,y,name,count) => {
  const b = fresh(7)
  b.tiles = pattern()
  b.tiles[26] = x
  b.tiles[27] = y
  const s = play(b,[26,27])!.steps[0]
  expect(s.combo).toBe(name)
  if (count) expect(s.removed.length).toBe(count)
  else {
    const targets = b.tiles.flatMap((v,i) => v === 2 ? [i] : [])
    expect(targets.every(i => s.activated.includes(i))).toBe(true)
    expect(targets.every(i => name === 'mines' ? kind(s.tiles[i]) === Bomb : [Row,Column].includes(kind(s.tiles[i])))).toBe(true)
  }
})

it('радуга выбирает цвет соседа, а взрывы у края не заходят на другой ряд', () => {
  const b = fresh(82)
  b.tiles[0] = 40
  const picked = color(b.tiles[1])
  const first = play(b,[0,1])!.steps[0]
  expect(first.removed.length).toBe(b.tiles.filter(v => v === picked).length+1)
  b.tiles[0] = 30
  expect(hammer(b,0,0)!.steps[0].removed.sort()).toEqual([0,1,8,9])
})

it('каскад спецфигур, один слой льда за волну и сбор яблока внизу', () => {
  const b = fresh(94)
  b.tiles[56] = 10
  b.tiles[63] = 20
  b.tiles[48] = Apple
  b.ice[56] = 2
  const r = hammer(b,56,0)!
  expect(r.steps[0].activated).toContain(63)
  expect(r.steps[1].ice[56]).toBe(1)
  expect(r.apples).toBe(1)
  expect(r.frost).toBeGreaterThan(0)
  expect(hammer(b,48,1)).toBeNull()
})

it('выводит из тупика и сохраняет состав камней', () => {
  const b = fresh(18)
  b.tiles = pattern()
  expect(moves(b.tiles)).toHaveLength(0)
  const fixed = shuffle(b)
  expect(moves(fixed.tiles).length).toBeGreaterThan(0)
  expect(matches(fixed.tiles).clear.size).toBe(0)
  expect(fixed.tiles.sort()).toEqual(b.tiles.sort())
})

it('headless · 30 ходов с гравитацией, множителем и повтором', () => {
  let board = fresh(17)
  let largest = 0
  for (let i = 0; i < 30; i++) {
    const pair = moves(board.tiles)[0]
    const r = play(board,pair)!
    expect(r).toEqual(play(board,pair))
    const points = r.steps.reduce((sum,s) =>
      sum + s.removed.length * scoring.perGem * Math.min(s.chain,scoring.chainCap),0)
    expect(r.points).toBe(points)
    expect(matches(r.board.tiles).clear.size).toBe(0)
    expect(r.board.tiles.every(v => v >= 0 && v <= 45)).toBe(true)
    largest = Math.max(largest,r.steps.length)
    board = r.board
  }
  expect(largest).toBeGreaterThan(1)
})
