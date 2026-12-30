// Centres in percent of the farm. The two ends are resting places.
// Keep the central crossroads, signs, guest and ornament slots accessible.
export type Point=[number,number]
const upperLeft:Point[]=[[39,30],[50,32],[50,38]]
const lowerLeft:Point[]=[[40,61],[43,56],[41,48],[26,46]]
const lowerRight:Point[]=[[60,63],[58,56],[62,50],[74,48.5]]
export const trails:Point[][]=[
  lowerRight,[[91,34],[93,29],[93,23],[79,22]],upperLeft,lowerLeft,
  [[43,32],[53,31],[64,26],[79,27],[88,32]],[[46,62],[56,61],[66,57],[77,59]],
  lowerRight,upperLeft,lowerLeft
]

export function patrol(i:number){
  const path=trails[i],speed=[12,9,10,12,17,11,15,13,16][i]
  const legs=path.slice(1).map(([x,y],j)=>{
    const [u,v]=path[j]
    const dx=x-u,dy=y-v
    return {u,v,dx,dy,ms:1000*Math.hypot(dx,dy*1.9)/speed}
  })
  const duration=legs.reduce((s,l)=>s+l.ms,0),rest=1900+i%4*330
  const cycle=2*(duration+rest)
  return (elapsed:number)=>{
    const clock=Math.max(0,elapsed-1100-i%5*250+rest)%cycle
    const back=clock>=duration+rest
    let t=back?cycle-clock:clock-rest
    const moving=t>0&&t<duration
    let j=0
    while(j<legs.length-1&&t>legs[j].ms)t-=legs[j++].ms
    const leg=legs[j]
    const f=Math.max(0,Math.min(1,t/leg.ms))
    return {x:leg.u+leg.dx*f,y:leg.v+leg.dy*f,right:moving&&((leg.dx>=0)!==back),moving}
  }
}
