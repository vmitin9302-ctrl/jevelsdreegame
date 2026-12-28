import { cells, colors, size } from '../config/tuning'
import { next } from './random'

export type Board = { tiles: number[]; ice: number[]; seed: number; palette: number }
export type Pair = [number, number]
export const Row = 1, Column = 2, Bomb = 3, Rainbow = 4, Apple = 50
export const kind = (t: number) => Math.floor(t / 10)
export const color = (t: number) => t < 40 && t >= 0 ? t % 10 : -1
export const special = (t: number) => t >= 10 && t < Apple
export const row = (i: number) => Math.floor(i / size)
export const col = (i: number) => i % size
export const inside = (i: number) => Number.isInteger(i) && i >= 0 && i < cells

export function draw(b: Board, n = b.palette) {
  b.seed = next(b.seed)
  return b.seed % n
}

export function copyBoard(b: Board): Board {
  return { ...b, tiles: b.tiles.slice(), ice: b.ice.slice() }
}

export function swap(t: number[], a: number, b: number) {
  const item = t[a]
  t[a] = t[b]
  t[b] = item
}

function completes(t: number[], i: number, c: number) {
  if (c < 0) return false
  for (const d of [1, size]) {
    const x = d === 1 ? col(i) : row(i)
    const left = x > 0 && color(t[i - d]) === c
    const right = x < size - 1 && color(t[i + d]) === c
    if (left && right || left && x > 1 && color(t[i - 2*d]) === c ||
        right && x < size - 2 && color(t[i + 2*d]) === c) return true
  }
  return false
}

export function legal(t: number[], a: number, b: number) {
  if (!inside(a) || !inside(b) || Math.abs(row(a)-row(b)) + Math.abs(col(a)-col(b)) !== 1) return false
  const x = t[a], y = t[b]
  if (special(x) && special(y)) return true
  if (kind(x) === Rainbow || kind(y) === Rainbow) return x !== Apple && y !== Apple
  if (color(x) === color(y)) return false
  swap(t, a, b)
  const valid = completes(t, a, color(y)) || completes(t, b, color(x))
  swap(t, a, b)
  return valid
}

export function moves(t: number[], first = false) {
  const result: Pair[] = []
  for (let i = 0; i < cells; i++) {
    if (col(i) < size - 1 && legal(t, i, i+1)) result.push([i, i+1])
    if (row(i) < size - 1 && legal(t, i, i+size)) result.push([i, i+size])
    if (first && result.length) break
  }
  return result
}

export function fresh(seed: number, palette = colors): Board {
  const b = { seed, palette, tiles: new Array<number>(cells), ice: Array<number>(cells).fill(0) }
  const t = b.tiles
  do {
    for (let i = 0; i < cells; i++) {
      do t[i] = draw(b)
      while (col(i) > 1 && t[i] === t[i-1] && t[i] === t[i-2] ||
             row(i) > 1 && t[i] === t[i-size] && t[i] === t[i-2*size])
    }
  } while (!moves(t, true).length)
  return b
}

export function shuffle(input: Board): Board {
  const b = copyBoard(input)
  const pool = b.tiles.filter(t => t !== Apple)
  for (let attempt = 0; attempt < 1000; attempt++) {
    for (let i = pool.length-1; i > 0; i--) swap(pool, i, draw(b, i+1))
    let j = 0
    for (let i = 0; i < cells; i++) if (b.tiles[i] !== Apple) b.tiles[i] = pool[j++]
    if (!b.tiles.some((v,i) => completes(b.tiles, i, color(v))) && moves(b.tiles, true).length) return b
  }
  const replacement = fresh(b.seed, b.palette)
  b.seed = replacement.seed
  b.tiles = input.tiles.map((v,i) => v === Apple ? Apple : kind(v)*10 + replacement.tiles[i])
  return moves(b.tiles, true).length ? b : shuffle(b)
}
