import {goals,phaseTargets,schedule,type Quest} from './levelTemplates'
import type {Obstacle} from './obstacles'
export const themes=[
  ['Ночь светлячков','Часть камней сияет слабее до первого хода.'],
  ['Ливень','На 3-м и 7-м ходах появится лужа.'],
  ['Сбор урожая','На старте есть дополнительная бомба.'],
  ['Заморозки','Две свободные клетки покроются льдом.']
]
export const storm=[3,7]
export const chapterRule=(n:number)=>n<=60?-1:Math.floor((n-61)/schedule.chapter)%themes.length
export const sentinels=[
  {name:'Хранитель',order:[0,1,2],targets:phaseTargets,portrait:0,tip:''},
  {name:'Цапля ливней',order:[2,0,1],targets:[4,10,1],portrait:2,tip:'Собери капли нужного цвета, убери 10 камней и активируй спецфигуру.'},
  {name:'Барсук дубравы',order:[1,2,0],targets:[1,5,12],portrait:3,tip:'Активируй спецфигуру, собери цвет, затем убери 12 камней.'}
]
export const echo={water:[14,21,28,35],lights:[10,25,38,53],keys:[8,55],runes:[46,19,50],rescue:[26,29]}
export const variant=(n:number)=>n%10===5&&n>=65&&Math.floor((n-15)/50)%2===1
export function constellation(k:Quest,alt:boolean){
  return (alt&&(echo as Partial<Record<Quest,number[]>>)[k])||goals[k]
}
const elites:Partial<Record<number,Obstacle>>={8:'chain',18:'mud',28:'web'}
export const eliteAt=(n:number)=>n<68?undefined:elites[n%30]
