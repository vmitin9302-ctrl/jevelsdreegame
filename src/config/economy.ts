export const tools = ['hammer','mix','extra'] as const
export type Tool = typeof tools[number]
export const price = [100, 200, 380, 640]
export const toolsConfig = {
  hammer:{ image:12, limit:2, power:[1,2,3,5,9] },
  mix:{ image:13, limit:2, power:[1,2,3,4,5] },
  extra:{ image:14, limit:1, power:[3,4,5,6,7] }
}
export const rewards = {
  wallet:120, stock:3, first:90, repeat:20, perStar:10, toolEvery:2, starsAt:[0.15,0.35]
}
