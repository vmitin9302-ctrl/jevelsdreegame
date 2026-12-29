import { gem, icon } from './components'

// Keep the menu independent of the level atlas.
export function air(zone:number,menu=false){
  const frame=[11,10,10,0,11,8,3][zone%7]
  const mote=menu?gem(15):icon(frame,'glints')
  return `<div class="air weather-${zone}" aria-hidden="true">${menu?'':icon(1,'glints')}
    ${Array.from({length:8},(_,i)=>`<span style="left:${(i*37+zone*7)%99}%;animation-delay:-${i*1.7}s">${mote}</span>`).join('')}</div>`
}
