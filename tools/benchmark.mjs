import { build } from 'vite'
import { writeFileSync } from 'node:fs'
// Compile the same TypeScript as the worker, without filesystem output or a dev server.
const result=await build({configFile:false,logLevel:'silent',build:{
  lib:{entry:'src/core/levels.ts',formats:['es'],fileName:'benchmark'},write:false,minify:false}})
const code=[result].flat()[0].output.find(x=>x.type==='chunk').code
const {generate,alphabet}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const rebuild=process.argv.includes('--regenerate')
const profile=process.argv.includes('--compare')
const times=[],raw=[]
let salts=''
for(let n=1;n<=10000;n++){
  const start=performance.now()
  const level=generate(n)
  times.push(performance.now()-start)
  if(profile||rebuild){
    const then=performance.now()
    const original=generate(n,false,0)
    raw.push(performance.now()-then)
    if(!rebuild&&JSON.stringify(level)!==JSON.stringify(original))throw Error('Unexpected layout '+n)
    if(original.salt>=alphabet.length)throw Error('Increase encoding range '+n)
    salts+=alphabet[original.salt]
  }
}
if(rebuild)writeFileSync('src/config/salts.json',JSON.stringify(salts.match(/.{100}/g),null,2)+'\n')
function report(label,data){
  data.sort((a,b)=>a-b)
  const quantile=n=>Number(data[n-1].toFixed(2))
  console.log(label,{p50:quantile(5000),p95:quantile(9500),p99:quantile(9900),max:quantile(10000),
    above50:data.filter(t=>t>50).length,above150:data.filter(t=>t>150).length})
}
if(raw.length)report('From salt 0, ms',raw)
report('Release, ms',times)
