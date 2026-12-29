import { words } from '../content/ru'
import { stars, type Save } from '../core/save'

export function icon(i:number, sheet='icons') {
  return `<i aria-hidden="true" class="icon ${sheet}" style="--x:${i%4*100/3}%;--y:${Math.floor(i/4)*100/3}%"></i>`
}
export const gem = (n:number) => icon(n,'gems')
export const button = (id:string, label:string, skin='green', disabled=false) =>
  `<button type="button" data-do="${id}" class="btn ${skin}" ${disabled?'disabled':''}>${label}</button>`
export const roundButton = (id:string, i:number, name:string) =>
  `<button type="button" class="round" data-do="${id}" aria-label="${name}">${icon(i)}</button>`
export const wallet = (p:Save) => `<div class="wallet">
  <span aria-label="${words.coins}">${gem(10)}${p.coins}</span><span aria-label="${words.stars}">${gem(11)}${stars(p)}</span></div>`
export const spirit = '<div class="fox" data-actor="fox"></div>'
export const friends = () => `<div class="friends"><div class="mira" data-actor="mira"></div>${spirit}</div>`
export const panel = (body:string) => `<section class="panel">${body}</section>`
