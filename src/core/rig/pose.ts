type Track = number[][]
export type Clip = { duration:number; tracks:Record<string,Track>; events?:(number|string)[][] }

export function pose(keys:Track,time:number) {
  const i=keys.findIndex(k=>k[0]>time)
  if (i<=0) return (i<0?keys.at(-1)!:keys[0]).slice(1)
  const a=keys[i-1], b=keys[i]
  const t=(time-a[0])/(b[0]-a[0])
  const eased=t*t*(3-2*t)
  return a.slice(1).map((v,j)=>v+(b[j+1]-v)*eased)
}

export function cues(clip:Clip,from:number,to:number) {
  return (clip.events??[]).filter(([ms])=>from<Number(ms) && Number(ms)<=to).map(pair=>String(pair[1]))
}
