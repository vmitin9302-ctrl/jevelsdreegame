export const size = 8
export const cells = size * size
export const colors = 6
export const scoring = { perGem: 10, chainCap: 5, maxCascades: 80 }
export const combos = {
  cross: { rows: 1, cols: 1 },
  sweep: { rows: 3, cols: 3 },
  blast: { radius: 2 },
  stripes: { convert: 'line' },
  mines: { convert: 'bomb' },
  prism: { clearAll: true }
} as const
export type Combo = keyof typeof combos
export const bombRadius = 1
