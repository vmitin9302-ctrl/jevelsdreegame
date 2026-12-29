import { appleRows, cycle, lessons, solverChoices, steps, type Plan } from '../config/levels'
import { cells, size } from '../config/tuning'
import { Apple, draw, fresh, moves, row, type Board, type Pair } from './board'
import { play, type Result } from './play'
import { next } from './random'

export type Level = Plan & { number:number; salt:number; target:number; board:Board; solution:Pair[] }

export function plan(number: number): Plan {
  if (!Number.isSafeInteger(number) || number < 1) throw new Error('Неверный номер поляны')
  if (number <= lessons.length) return lessons[number-1]
  const goal = cycle[(number-1) % cycle.length]
  const step = steps.filter(s => s.start <= number).at(-1)!
  const seed = next(Math.imul(number,0x9e3779b1) ^ Math.floor(number / 2**32))
  return { seed, goal, amount:step[goal], turns:step.turns, palette:step.palette, double:step.double }
}

function layout(p: Plan, salt: number) {
  const b = fresh(next(p.seed ^ Math.imul(salt,0x85ebca6b)),p.palette)
  const target = draw(b)
  if (p.goal === 'ice') {
    for (let n = 0; n < p.amount-p.double; n++) {
      let i = draw(b,cells)
      while (b.ice[i]) i = (i+1) % cells
      b.ice[i] = n < p.double ? 2 : 1
    }
  }
  if (p.goal === 'apple') {
    const start = draw(b,size-p.amount+1)
    for (let n = 0; n < p.amount; n++) {
      const x = start + n
      const y = appleRows.start[p.amount] + draw(b,appleRows.spread)
      b.tiles[x + size*y] = Apple
    }
  }
  return { board:b, target }
}

export function gain(level: Pick<Level,'goal'|'target'>, result: Result) {
  switch (level.goal) {
    case 'gem': return result.gems[level.target]
    case 'ice': return result.frost
    case 'apple': return result.apples
    case 'score': return result.points
  }
}

function appleDepth(b: Board) {
  let y = 0
  b.tiles.forEach((v,i) => { if (v === Apple) y += row(i) })
  return y
}

// A witness is a sequence of ordinary swaps, checked by the actual game reducer.
export function solve(level: Level): Pair[] | null {
  let board = level.board
  let left = level.amount
  const route: Pair[] = []
  for (let turn = 0; turn < level.turns; turn++) {
    const options = moves(board.tiles)
    if (!options.length) break
    let best = -Infinity
    let chosen = options[0]
    let result: Result | undefined
    for (let index = 0; index < Math.min(solverChoices,options.length); index++) {
      const pair = options[(board.seed + index) % options.length]
      const r = play(board,pair)!
      const progress = gain(level,r)
      const depth = level.goal === 'apple' ? appleDepth(r.board) : 0
      const value = progress*10000 + depth*100 + r.points
      if (value > best) {
        best = value
        chosen = pair
        result = r
      }
      if (progress >= left) break
    }
    route.push(chosen)
    board = result!.board
    left -= gain(level,result!)
    if (left <= 0) return route
  }
  return null
}

export function generate(number: number): Level {
  const p = plan(number)
  for (let salt = 0; ; salt++) {
    const level: Level = { ...p, ...layout(p,salt), number, salt, solution:[] }
    const solution = solve(level)
    if (solution) return { ...level, solution }
  }
}
