export const zones = [
  { name:'Яблоневый двор', stars:0 },
  { name:'Солнечный луг', stars:3 },
  { name:'Медовый склон', stars:8 },
  { name:'Зелёная роща', stars:15 },
  { name:'Сад желаний', stars:24 }
]
export const effects = {
  percent:[3,6,10], flat:[4,8,14], turns:[1,2,3],
  hammer:[4,2,1], mix:[4,2,1], extra:[4,2,1]
}
export type Effect=keyof typeof effects
type Plot={ name:string;zone:number;effect:Effect;cost:number;x:number;y:number }
export const plots:Plot[]=[
  { name:'Дом Миры',zone:0,effect:'percent',cost:60,x:25,y:78 },
  { name:'Колодец',zone:0,effect:'turns',cost:90,x:76,y:77 },
  { name:'Яблоня',zone:0,effect:'flat',cost:70,x:51,y:67 },
  { name:'Амбар',zone:1,effect:'hammer',cost:125,x:20,y:58 },
  { name:'Мельница',zone:1,effect:'percent',cost:130,x:79,y:57 },
  { name:'Курятник',zone:2,effect:'flat',cost:160,x:49,y:49 },
  { name:'Огород',zone:2,effect:'mix',cost:155,x:21,y:40 },
  { name:'Пасека',zone:2,effect:'percent',cost:175,x:79,y:40 },
  { name:'Теплица',zone:3,effect:'extra',cost:210,x:50,y:32 },
  { name:'Овечий загон',zone:3,effect:'flat',cost:190,x:24,y:24 },
  { name:'Фонтан',zone:4,effect:'percent',cost:230,x:77,y:22 },
  { name:'Беседка',zone:4,effect:'flat',cost:245,x:50,y:15 }
]
export const stages=[1,2,4]
export const milestones=[1,3,6,10,15,21,28,36]
export const giftCoins=40
