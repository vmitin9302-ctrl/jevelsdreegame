import { cells, size } from '../config/tuning'
import { Bomb, Column, Rainbow, Row, color } from './board'

type Run = { indices: number[]; direction: number }
export type Hits = { clear: Set<number>; spawn: Map<number, number> }

function runs(t: number[]) {
  const groups: Run[] = []
  for (const d of [1, size]) {
    for (let line = 0; line < size; line++) {
      const start = d === 1 ? line * size : line
      let length = 1
      for (let j = 1; j <= size; j++) {
        const end = start + j * d
        const c = color(t[end - d])
        if (j < size && c >= 0 && color(t[end]) === c) {
          length++
          continue
        }
        if (length >= 3) groups.push({
          indices: Array.from({ length }, (_, n) => end - (length - n) * d),
          direction: d === 1 ? Row : Column
        })
        length = 1
      }
    }
  }
  return groups
}

export function matches(t: number[], preferred: number[] = []): Hits {
  const groups = runs(t)
  const clear = new Set<number>()
  const spawn = new Map<number, number>()
  const direction = new Uint8Array(cells)
  for (const g of groups) for (const i of g.indices) {
    clear.add(i)
    direction[i] |= g.direction
  }
  for (const { indices, direction: line } of groups) {
    const cross = indices.find(i => direction[i] === (Row | Column))
    if (indices.length < 4 && cross === undefined) continue
    const at = cross ?? preferred.find(i => indices.includes(i)) ?? indices[Math.floor(indices.length/2)]
    const type = indices.length >= 5 ? Rainbow : cross !== undefined ? Bomb : line
    if (type > Math.floor((spawn.get(at) ?? 0)/10)) spawn.set(at, type*10 + color(t[at]))
  }
  return { clear, spawn }
}
