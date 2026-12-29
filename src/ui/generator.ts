import { candidate, firstSalt, type Level } from '../core/levels'

let idle:Worker|undefined
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){idle?.terminate();idle=undefined}
})
// A successful request can lend its worker to the next level. Cancellation never does.
export function requestLevel(n:number,trial:boolean,done:(l:Level)=>void,fail:()=>void){
  let worker:Worker|undefined,cancelled=false
  let salt=firstSalt(n,trial)
  const finish=(level:Level)=>{
    if(cancelled)return
    if(worker){
      worker.onmessage=worker.onerror=null
      if(document.hidden)worker.terminate()
      else idle=worker
      worker=undefined
    }
    done(level)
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
    worker=idle??new Worker(new URL('../game/level.worker.ts',import.meta.url),{type:'module'})
    idle=undefined
    worker.onmessage=({data})=>{
      if(data.error){worker?.terminate();if(!cancelled)fail()}
      else finish(data.level)
    }
    worker.onerror=event=>{event.preventDefault();worker?.terminate();worker=undefined;setTimeout(fallback,0)}
    worker.postMessage({n,trial})
  }catch {worker?.terminate();worker=undefined;setTimeout(fallback,0)}
  return ()=>{cancelled=true;worker?.terminate()}
}
