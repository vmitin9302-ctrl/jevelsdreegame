export type Goal = 'gem' | 'ice' | 'apple' | 'score'
export type Plan = { seed:number; goal:Goal; amount:number; turns:number; palette:number; double:number }

// Порядок уроков синхронизирован с подсказками Миры.
export const lessons: Plan[] = [
  { seed:151, goal:'gem', amount:5, turns:20, palette:5, double:0 },
  { seed:212, goal:'score', amount:350, turns:20, palette:5, double:0 },
  { seed:830, goal:'ice', amount:2, turns:23, palette:5, double:0 },
  { seed:104, goal:'gem', amount:9, turns:21, palette:5, double:0 },
  { seed:805, goal:'apple', amount:1, turns:24, palette:5, double:0 },
  { seed:603, goal:'score', amount:620, turns:20, palette:5, double:0 },
  { seed:49, goal:'ice', amount:5, turns:24, palette:5, double:1 },
  { seed:383, goal:'gem', amount:12, turns:20, palette:5, double:0 },
  { seed:992, goal:'apple', amount:2, turns:25, palette:5, double:0 },
  { seed:161, goal:'score', amount:720, turns:20, palette:6, double:0 }
]

export const cycle: Goal[] = ['gem','ice','score','apple']
export const steps = [
  { start:11, palette:5, turns:24, gem:12, ice:5, double:1, apple:2, score:850 },
  { start:21, palette:6, turns:24, gem:13, ice:6, double:1, apple:2, score:900 },
  { start:41, palette:6, turns:23, gem:16, ice:7, double:2, apple:2, score:1050 },
  { start:71, palette:6, turns:22, gem:18, ice:8, double:2, apple:3, score:1200 },
  { start:121, palette:6, turns:21, gem:19, ice:9, double:3, apple:3, score:1350 }
]
export const appleRows = { spread:3, start:[0,0,1,3] }
export const solverChoices = 3
