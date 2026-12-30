export const keySites=[0,3,4,5,12,16]
export const appearance={
  newRank:2,stars:12, deliveries:5,
  adornment:[0,1,2], overlay:[-1,14,15],
  sizes:[0.82,0.94,1]
}

export function artwork(i:number, design:number, stage:number) {
  const index=Math.max(0,stage-1)
  if (!design && i<10) {
    const cols=i<8?4:2
    return {sheet:'farm'+Math.floor(i/4),frame:i%cols+cols*index,cols,rows:3,overlay:-1}
  }
  const sheet=!design?'timber':design===2||i>=16?'snow':'moss'
  const frame=!design?i-10:design===2?8+keySites.indexOf(i):i%16
  return {sheet,frame,cols:4,rows:4,overlay:appearance.overlay[index]}
}
