import { bombRadius, cells, combos, size, type Combo } from '../config/tuning'
import { Apple, Bomb, Column, Rainbow, Row, col, color, kind, row, type Pair } from './board'

export function combination(a: number, b: number): Combo {
  const low = Math.min(kind(a), kind(b))
  const high = Math.max(kind(a), kind(b))
  if (high === Rainbow) return low === Rainbow ? 'prism' : low === Bomb ? 'mines' : 'stripes'
  return high !== Bomb ? 'cross' : low === Bomb ? 'blast' : 'sweep'
}

export function area(i: number, radius: number) {
  const result = []
  for (let j = 0; j < cells; j++)
    if (Math.max(Math.abs(row(i)-row(j)), Math.abs(col(i)-col(j))) <= radius) result.push(j)
  return result
}

function lines(clear: Set<number>, at: number, rows: number, cols: number) {
  for (let i = 0; i < cells; i++)
    if (Math.abs(row(i)-row(at)) < rows/2 || Math.abs(col(i)-col(at)) < cols/2) clear.add(i)
}

export function combine(t:number[],pair:Pair,clear:Set<number>,activated:Set<number>,converted:number[]=[],visible=t){
  const [a,b] = pair
  const name = combination(t[a], t[b])
  const rule = combos[name]
  for (const i of pair) {
    clear.add(i)
    // The coloured member of a conversion is itself one of the launch sites.
    if(!('convert' in rule)||kind(t[i])===Rainbow)activated.add(i)
  }
  if ('rows' in rule) lines(clear,b,rule.rows,rule.cols)
  else if ('radius' in rule) area(b,rule.radius).forEach(i => clear.add(i))
  else if ('clearAll' in rule) t.forEach((_,i) => clear.add(i))
  else {
    const c = Math.max(color(t[a]),color(t[b]))
    let n = 0
    visible.forEach((v,i) => {
      if (color(v)!==c)return
      converted.push(i)
      const shape = rule.convert === 'bomb' ? Bomb : n++ % 2 ? Column : Row
      t[i] = shape * 10 + c
      clear.add(i)
    })
  }
  return name
}

export function expand(t: number[], clear: Set<number>, activated: Set<number>, target?: number,visible=t) {
  // Set visits newly inserted cells as well, so blasts chain exactly once.
  for (const i of clear) {
    const v = t[i]
    if (visible[i]<0||activated.has(i) || v < 10 || v === Apple) continue
    activated.add(i)
    switch (kind(v)) {
      case Row: lines(clear,i,1,0); break
      case Column: lines(clear,i,0,1); break
      case Bomb: area(i,bombRadius).forEach(j => clear.add(j)); break
      case Rainbow: {
        const c = target ?? v % 10
        visible.forEach((gem,j) => { if (color(gem) === c) clear.add(j) })
        break
      }
    }
  }
  for (const i of clear) if (t[i] === Apple && i < cells-size) clear.delete(i)
}
