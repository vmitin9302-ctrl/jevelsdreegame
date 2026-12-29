export const traps=['spread','frog','fuse','wind'] as const
export type Trap=typeof traps[number]
export const hazardRules={
  spread:{period:4,frame:10,weight:3}, frog:{period:3,frame:11,weight:3},
  fuse:{period:6,frame:12,weight:4}, wind:{period:4,frame:13,weight:3}
}
export const trapCells=[18,21,34,37,43,12]
export const spreadLimit=4
