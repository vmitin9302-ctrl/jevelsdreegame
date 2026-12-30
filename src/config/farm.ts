export const zones = [
  [5,5], [5,5], [8,7], [12,10], [17,13], [22,16], [30,21]
] as const
export const ids = 'house well tree barn mill coop field hive glass sheep feeder bench cow goat pond horse bakery dairy kitchen lights bridge flowers scare swing'.split(' ')
export const effects = {
  percent:[3,6,10], flat:[4,8,14], turns:[1,2,3], first:[6,12,20],
  hammer:[4,2,1], mix:[4,2,1], extra:[4,2,1],
  storage:[20,50,90], speed:[6,10,15], discount:[2,4,6],
  yield:[2,4,6], growth:[5,10,18], cozy:[1,2,4]
}
export type Effect=keyof typeof effects
const locations:[number,number,Effect][]=[
  [0,60,'percent'],[0,90,'turns'],[2,70,'yield'],[0,125,'storage'],
  [5,210,'percent'],[0,110,'hammer'],[1,95,'mix'],[3,175,'percent'],
  [1,160,'growth'],[4,190,'flat'],[2,90,'cozy'],[6,245,'cozy'],
  [4,225,'first'],[4,230,'extra'],[3,140,'yield'],[4,290,'speed'],
  [5,280,'flat'],[5,300,'first'],[5,260,'discount'],[6,290,'cozy'],
  [3,150,'cozy'],[1,70,'cozy'],[1,120,'discount'],[2,115,'cozy']
]
export const plots=locations.map(([zone,cost,effect],i)=>({ id:ids[i],zone,cost,effect }))
export const stages=[1,2,4]
export const milestones=[1,3,6,10,15,21,28,36,45,55,66,72]
export const giftCoins=40
export const rules={
  duration:[[30,600,7200],[45,780,9000],[60,1200,10800],[75,1500,14400],
    [90,2100,21600],[105,2700,28800],[120,3600,43200]],
  ms:1000, refund:0.75, speedSeconds:60, crewStars:14, farmWin:5, lessonWin:3, animalWin:8,
  maxCycles:2, baseSlots:32, sale:1, premiumSale:6, plotCount:6,
  day:86400000, initialFeed:3, orderTurn:1, seats:3, decorCap:20
}
export const positions=[[[30,38],[70,61]],[[30,32],[70,42],[33,62]],[[24,31],[76,34],[24,61],[76,63]]]
