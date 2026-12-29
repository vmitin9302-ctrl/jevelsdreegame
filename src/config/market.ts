import type { Stock } from './farmGoods'
export const decor=['Фонарь','Дорожка','Скамья','Пруд','Тележка','Арка']
export const commerce={donation:480,limit:9,starCoins:110,crowns:5,prices:[360,290,430],forge:115}
export const formulas:{station:number;cost:Stock}[]=[
  {station:16,cost:[[0,2],[1,1]]},
  {station:18,cost:[[2,2],[3,1]]},
  {station:16,cost:[[13,1],[4,1]]}
]
