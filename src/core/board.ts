import { cells, colors, size } from '../config/tuning'
import { cloneField, fixed, masked, type Terrain } from './terrain'
import { next } from './random'

export type Board = { field?:Terrain; tiles: number[]; ice: number[]; seed: number; palette: number }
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
  return { ...b, field:b.field?cloneField(b.field):undefined, tiles: b.tiles.slice(), ice: b.ice.slice() }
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

export function legal(input:Board|number[],a:number,b:number) {
  return Array.isArray(input)?check(input,a,b):check(masked(input.tiles,input.field),a,b,input.field)
}
function check(t:number[],a:number,b:number,f?:Terrain) {
  if(f && (fixed(f,a)||fixed(f,b))) return false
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

export function moves(input:Board|number[],first=false) {
  const f=Array.isArray(input)?undefined:input.field
  const t=Array.isArray(input)?input:masked(input.tiles,f)
  const result: Pair[] = []
  for (let i = 0; i < cells; i++) {
    if (col(i) < size - 1 && check(t,i,i+1,f)) result.push([i, i+1])
    if (row(i) < size - 1 && check(t,i,i+size,f)) result.push([i, i+size])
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
  const movable=(v:number,i:number)=>v!==Apple&&!fixed(b.field,i)
  const pool = b.tiles.filter(movable)
  for (let attempt = 0; attempt < 1000; attempt++) {
    for (let i = pool.length-1; i > 0; i--) swap(pool, i, draw(b, i+1))
    let j = 0
    for (let i = 0; i < cells; i++) if (movable(b.tiles[i],i)) b.tiles[i] = pool[j++]
    const visible=masked(b.tiles,b.field)
    if (!visible.some((v,i) => completes(visible,i,color(v))) && moves(b,true).length) return b
  }
  const replacement = fresh(b.seed, b.palette)
  b.seed = replacement.seed
  b.tiles=input.tiles.map((v,i)=>!movable(v,i)||special(v)?v:replacement.tiles[i])
  const visible=masked(b.tiles,b.field)
  return moves(b,true).length&&!visible.some((v,i)=>completes(visible,i,color(v)))?b:shuffle(b)
}
