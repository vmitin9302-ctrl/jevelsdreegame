export const breedIds='hen spotted henSilk cow cowCream cowMoon sheep sheepGrey goat goatBrown bee beeMoon duck duckGreen horse pony cat catBlack dog dogBrown'.split(' ')
export const species=[
  // building, favourite food, product, cycle in seconds, first portrait, breeds, toy
  [5,0,7,120,0,3,0],[12,1,8,300,3,3,1],[9,2,9,480,6,2,1],
  [13,2,12,360,8,2,0],[7,6,10,600,10,2,1],[14,0,11,240,12,2,0],
  [15,1,-1,900,14,2,1],[0,8,-1,300,16,2,0],[3,2,-1,300,18,2,1]
].map(([site,food,product,seconds,first,count,toy])=>({site,food,product,seconds,first,count,toy}))
export const traits=['fast','twin','cozy','twin','care','moon','fast','twin','care','fast',
  'fast','twin','twin','fast','fast','care','cozy','care','care','fast'] as const
export const animalRules={
  fast:8, twin:6, love:2, cap:20, happy:3, gold:5, moon:8, care:2, treatEvery:6, adoptionSite:5,
  duck:5,horse:6,cat:7,dog:8,feed:14,golden:22,royal:23, egg:7, nameLength:16,
  chance:100,starter:[0,1,2,6], extraMood:1
}
