import { size } from '../config/tuning'
import { Apple,col,type Board } from '../core/board'
import { frame } from '../ui/farmArt'

export function showBaskets(host:HTMLElement|null,board:Board,caught:number[]){
  if(!host)return
  const old=host.querySelector<HTMLElement>('.baskets')
  const nests=board.field?.blocks.flatMap((v,i)=>v?.kind==='nest'?[i]:[])
  const fruit=board.tiles.flatMap((v,i)=>v===Apple?[i]:[])
  const columns=new Set((nests?.length?nests:[...fruit,...caught]).map(col))
  if(!columns.size){old?.remove();return}
  const markers=old??document.createElement('div')
  markers.className='baskets'
  markers.ariaHidden='true'
  markers.innerHTML=[...columns].map(c=>{
    const hit=caught.some(i=>col(i)===c)
    return `<span style="--basket-x:${100*(c+.5)/size}%">${frame('worksite',2,2,2,hit?'basket caught':'basket')}</span>`
  }).join('')
  if(!old)host.append(markers)
}
