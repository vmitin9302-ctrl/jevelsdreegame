import type { Obstacle } from './obstacles'
import type { Trap } from './traps'
import type { Mechanic } from './mechanics'

export type Feature=Obstacle|Trap|Mechanic
export const lessonsAt:Record<number,Feature>={
  3:'ice',11:'grass',16:'chain',21:'web',26:'rock',31:'mud',36:'fog',41:'seal',46:'nest',
  51:'hedge',56:'spread',61:'frog',66:'fuse',71:'wind',76:'portal',81:'spring',86:'belt',91:'lift',96:'dual'
}
export const progression=Object.entries(lessonsAt).map(([n,item])=>({n:+n,item}))
export const puzzles=['water','lights','keys','runes','rescue'] as const
export type Quest=typeof puzzles[number]|'keeper'|'trial'|'normal'|'dual'
export const goals={
  water:[49,42,35,28],lights:[18,21,42,45],keys:[27,36],runes:[17,29,43],
  rescue:[33,38],keeper:[18,21,42],trial:[9,13,33,37,43],normal:[],dual:[]
}
export const phaseTargets=[9,1,4]
export const phaseCover:Obstacle[]=['grass','chain','ice']
export const stripes=[8,9,54,55]
export const formats=[
  [19,44,22,41],[25,38,10,53],[28,35,27,36],[9,54,14,49],[11,52,18,45],[24,39,32,31]
]
export const limits=[
  {from:11,low:1,high:8}, {from:21,low:2,high:11},{from:31,low:2,high:14},
  {from:41,low:3,high:15},{from:51,low:3,high:18},{from:61,low:4,high:20},
  {from:71,low:4,high:21},{from:81,low:5,high:23},{from:91,low:5,high:24},{from:101,low:6,high:25}
]
export const schedule={puzzle:10,offset:5,boss:20,chapter:30,bonus:6,base:24,late:121,trialCoins:75,
  life:3,helpMoves:2,trapEvery:3,second:101,shapeWeight:2,reroll:6}
