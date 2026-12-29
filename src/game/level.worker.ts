import { generate } from '../core/levels'

self.onmessage=({data}:{data:{n:number;trial:boolean}})=>{
  const {n,trial}=data
  try { self.postMessage({level:generate(n,trial)}) }
  catch { self.postMessage({error:true}) }
}
