export const bonding={
  max:5,perHeart:4,mood:2,care:1,pet:1,play:2,brush:2,request:3,
  requestCoins:4, cleanDays:2, otherBreedOrders:3,
  fairUnlock:12, fairDays:3, fairCoin:15, fairUnit:3,
  gift:8, guestCoin:15, guestMin:2, guestChance:15, guestScale:3,
  guestHour:18
}
export const guestNeeds=[0,1,2,5,6]
export const careKinds=['pet','brush','play','eat','harvest','joy','sleep','idle','angry','banish'] as const
export type Gesture=typeof careKinds[number]
