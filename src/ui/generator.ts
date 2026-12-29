import { candidate, firstSalt, type Level } from '../core/levels'

// A level request owns its worker until it finishes or the player leaves the screen.
export function requestLevel(n:number,trial:boolean,done:(l:Level)=>void,fail:()=>void){
  let worker:Worker|undefined,cancelled=false
  let salt=firstSalt(n,trial)
  const finish=(level:Level)=>{
    worker?.terminate()
    if(!cancelled)done(level)
  }
  const fallback=()=>{
    if(cancelled)return
    try{
      const level=candidate(n,trial,salt++)
      if(level)finish(level)
      else setTimeout(fallback,0)
    }catch{fail()}
  }
  try {
    worker=new Worker(new URL('../game/level.worker.ts',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
      if(data.error){worker?.terminate();if(!cancelled)fail()}
      else finish(data.level)
    }
    worker.onerror=event=>{event.preventDefault();worker?.terminate();setTimeout(fallback,0)}
    worker.postMessage({n,trial})
  }catch {setTimeout(fallback,0)}
  return ()=>{cancelled=true;worker?.terminate()}
}
