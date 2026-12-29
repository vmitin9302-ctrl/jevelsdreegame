import { cells, scoring, size, type Combo } from '../config/tuning'
import { Apple, Rainbow, color, copyBoard, draw, inside, kind, legal, moves, shuffle, special, swap,
  type Board, type Pair } from './board'
import { area, combine, expand } from './effects'
import { matches, type Hits } from './matches'

export type Step = {
  tiles: number[]; ice: number[]; removed: number[]; activated: number[]; created: number[];
  after: number[]; origins: number[]; chain: number; combo?: Combo
}
export type Result = {
  board: Board; points: number; gems: number[]; apples: number; frost: number; steps: Step[]; shuffled: boolean
}

function drop(b: Board, removed: Set<number>) {
  const origins = new Array<number>(cells)
  for (let x = 0; x < size; x++) {
    let bottom = cells-size+x
    for (let i = bottom; i >= 0; i -= size) if (!removed.has(i)) {
      origins[bottom] = i
      b.tiles[bottom] = b.tiles[i]
      bottom -= size
    }
    for (let source = x-size; bottom >= 0; bottom -= size, source -= size) {
      origins[bottom] = source
      b.tiles[bottom] = draw(b)
    }
  }
  return origins
}

function resolve(b: Board, hits: Hits, pair?: Pair): Result {
  const result: Result = { board:b, points:0, gems:Array(b.palette).fill(0), apples:0,
    frost:0, steps:[], shuffled:false }
  for (let chain = 1; ; chain++) {
    const { clear, spawn } = hits
    const t = b.tiles
    for (let i = cells-size; i < cells; i++) if (t[i] === Apple) clear.add(i)
    if (!clear.size) break
    if (chain > scoring.maxCascades) throw new Error('Слишком длинный каскад')
    const activated = new Set<number>()
    let combo: Combo | undefined
    let target: number | undefined
    if (chain === 1 && pair) {
      const [x,y] = pair.map(i => t[i])
      if (special(x) && special(y)) combo = combine(t,pair,clear,activated)
      else if (kind(x) === Rainbow || kind(y) === Rainbow) target = Math.max(color(x),color(y))
    }
    expand(t,clear,activated,target)
    const tiles = t.slice(), ice = b.ice.slice()
    for (const i of clear) {
      if (t[i] === Apple) result.apples++
      else if (color(t[i]) >= 0) result.gems[color(t[i])]++
      if (b.ice[i]) {
        b.ice[i]--
        result.frost++
      }
    }
    result.points += clear.size * scoring.perGem * Math.min(scoring.chainCap,chain)
    const removed = [...clear]
    for (const [i,gem] of spawn) {
      t[i] = gem
      clear.delete(i)
    }
    const origins = drop(b,clear)
    result.steps.push({ tiles, ice, removed, activated:[...activated], created:[...spawn.keys()],
      after:t.slice(), origins, chain, combo })
    hits = matches(t)
  }
  if (!moves(b.tiles,true).length) {
    result.board = shuffle(b)
    result.shuffled = true
  }
  return result
}

export function play(input: Board, pair: Pair) {
  const [a,b] = pair
  if (!legal(input.tiles,a,b)) return null
  const board = copyBoard(input)
  const t = board.tiles
  swap(t,a,b)
  const hits = matches(t,[b,a])
  if (special(t[a]) && special(t[b]) || kind(t[a]) === Rainbow || kind(t[b]) === Rainbow) {
    hits.clear = new Set(pair)
    hits.spawn.clear()
  }
  return resolve(board,hits,pair)
}

export function hammer(input: Board, at: number, radius: number, targets = area(at,radius)) {
  if (!inside(at) || input.tiles[at] === Apple) return null
  return resolve(copyBoard(input), { clear:new Set(targets), spawn:new Map() })
}
