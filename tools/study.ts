export type LevelCount={starts:number;wins:number;losses:number;firstWin:number|null}
export type Study={
  format:'JD-local-1'
  firstBuildSec:number|null
  firstCompleteSec:number|null
  levels:Record<number,LevelCount>
  observation?:{stuck:number[];exit:string}
}
const exits=['intro','briefing','board','victory','farm','build','finished','other']
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0
function check(row:Study){
  if(row?.format!=='JD-local-1'||!row.levels||typeof row.levels!=='object'||
    ![row.firstBuildSec,row.firstCompleteSec].every(s=>s===null||count(s))||
    (row.firstCompleteSec!==null&&(row.firstBuildSec===null||row.firstCompleteSec<row.firstBuildSec)))
    throw Error('Проверьте формат и время постройки')
  const obs=row.observation
  if(obs&&(!exits.includes(obs.exit)||!Array.isArray(obs.stuck)||!obs.stuck.every(n=>[1,2,3].includes(n))))
    throw Error('Проверьте коды наблюдений')
  for(const [key,c] of Object.entries(row.levels)){
    if(!count(+key)||+key<1||+key>20||![c.starts,c.wins,c.losses].every(count)||c.wins>c.starts||
      (c.wins===0?c.firstWin!==null:c.firstWin===null||!count(c.firstWin)||c.firstWin<1||c.firstWin>c.starts))
      throw Error('Проверьте счётчики полян')
  }
}
const ratio=(n:number,d:number)=>d?+(n/d).toFixed(3):null
function times(values:(number|null)[]){
  const sorted=values.filter(n=>n!==null).sort((a,b)=>a-b)
  const mid=sorted.length/2
  return {measured:sorted.length,within300:sorted.filter(n=>n<=300).length,missing:values.length-sorted.length,
    median:sorted.length?(sorted[Math.floor(mid)]+sorted[Math.ceil(mid)-1])/2:null}
}
export function analyse(rows:Study[]){
  for(const row of rows)check(row)
  const records=rows.flatMap(r=>r.observation?[r.observation]:[])
  const levels=Array.from({length:20},(_,i)=>{
    const samples=rows.map(row=>row.levels[i+1]).filter(c=>c?.starts)
    const starts=samples.reduce((n,c)=>n+c.starts,0)
    const wins=samples.reduce((n,c)=>n+c.wins,0)
    const passed=samples.filter(c=>c.wins>0)
    return {level:i+1,players:samples.length,starts,wins,winRate:ratio(wins,starts),
      firstTry:ratio(samples.filter(c=>c.firstWin===1).length,samples.length),
      attemptsToWin:ratio(passed.reduce((n,c)=>n+c.firstWin!,0),passed.length)}
  })
  return {players:rows.length,inTargetRange:rows.length>=10&&rows.length<=15,observed:records.length,
    construction:times(rows.map(r=>r.firstBuildSec)),completion:times(rows.map(r=>r.firstCompleteSec)),
    stuck:[1,2,3].map(n=>records.filter(obs=>obs.stuck.includes(n)).length),
    exits:Object.fromEntries(exits.map(stage=>[stage,records.filter(r=>r.exit===stage).length])),levels}
}
