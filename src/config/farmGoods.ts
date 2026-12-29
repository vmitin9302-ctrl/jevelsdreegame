export const items='wheat oats carrot pumpkin berry sunflower blossom egg milk wool honey feather goatMilk flour feed bread pie cheese curd ginger stew fabric gold moon'.split(' ')
export const seeds=[30,45,60,100,135,160,190]
export const plants={ amount:3, plainBeds:2, step:2, doubleCap:20 }
export type Stock=[item:number,quantity:number][]
export type Recipe={ station:number;rank:number;materials:Stock;output:number;amount:number }
export const recipes:Recipe[]=[
  {station:4,rank:1,materials:[[0,2]],output:13,amount:1},
  {station:4,rank:1,materials:[[0,1],[1,1]],output:14,amount:3},
  {station:16,rank:1,materials:[[13,1],[7,1]],output:15,amount:1},
  {station:16,rank:2,materials:[[13,1],[4,2],[7,1]],output:16,amount:1},
  {station:17,rank:1,materials:[[12,2]],output:17,amount:1},
  {station:17,rank:2,materials:[[8,2]],output:18,amount:1},
  {station:18,rank:1,materials:[[10,1],[13,1]],output:19,amount:1},
  {station:18,rank:2,materials:[[2,1],[3,2]],output:20,amount:1},
  {station:9,rank:2,materials:[[9,2]],output:21,amount:1}
]
export const orders:{needs:Stock;pay:number;station?:number;rank?:number}[]=[
  {needs:[[0,3],[2,2]],pay:24},{needs:[[7,2]],pay:29,station:5},{needs:[[4,3],[6,1]],pay:26},
  {needs:[[3,2],[1,2]],pay:24},{needs:[[8,2]],pay:30,station:12},{needs:[[10,2]],pay:32,station:7},
  {needs:[[11,2],[5,2]],pay:35,station:14},{needs:[[9,2]],pay:31,station:9},
  {needs:[[22,1]],pay:55,station:5},{needs:[[23,1]],pay:64,station:12,rank:3},
  ...recipes.map(({output,rank,station},i)=>({needs:[[output,1]] as Stock,pay:36+i*3,rank,station}))
]
export const delivery={toolEvery:3,rareEvery:5,coinLimit:160}
