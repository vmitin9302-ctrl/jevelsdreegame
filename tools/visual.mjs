import { chromium } from '@playwright/test'
import { build,preview } from 'vite'
import { resolve } from 'node:path'
import { ok } from 'node:assert'

// Use the same saved boards and touch events for each release under comparison.
const fixture=await build({configFile:false,logLevel:'silent',build:{
  lib:{entry:'src/core/archive.ts',formats:['es'],fileName:'fixture'},write:false,minify:false
},plugins:[{name:'fixtures',transform(code,id){
  if(id.endsWith('core/archive.ts'))return code+
    "\nexport {initial} from './save';export {begin,exchange} from './round';export {generate} from './levels';export {moves,fresh} from './board'"
}}]})
const source=[fixture].flat()[0].output.find(x=>x.type==='chunk').code
const {initial,begin,exchange,generate,moves,pack,fresh}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const cases=new Map()
function add(name,r,pair){
  const p=initial()
  p.level=5;p.round=r;p.intro=true
  cases.set(name,{state:pack(p),pair})
}
for(let i=1;i<100&&cases.size<2;i++){
  const r=begin(generate(5))
  r.board=fresh(i,5)
  const pair=moves(r.board)[0]
  const out=exchange(structuredClone(r),pair)
  if(out.steps[0].removed.length!==3)continue
  if(out.steps.length<3)add(out.steps.length===1?'match':'cascade',r,pair)
}
ok(cases.size===2)
for(const [name,a,b] of [['line',10,4],['stripes',40,12],['mines',40,32],['prism',40,41]]){
  const r=begin(generate(5)),t=r.board.tiles
  for(let i=0;i<t.length;i++)t[i]=(i%8+2*Math.floor(i/8))%5
  t[27]=a;t[28]=b
  if(name==='line')t[20]=t[36]=0
  ok(exchange(structuredClone(r),[27,28]))
  add(name,r,[27,28])
}

const server=await preview({configFile:false,build:{outDir:resolve(process.argv[2]??'dist')},
  preview:{host:'127.0.0.1',port:4208,strictPort:true}})
let browser
try{
  browser=await chromium.launch({channel:process.env.PLAY_CHANNEL})
  console.log(browser.version())
  for(const [name,{state,pair}] of cases){
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'no-preference'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(10000)
    await page.addInitScript(s=>localStorage.setItem('jevels.dree',s),state)
    await page.goto('http://127.0.0.1:4208/')
    const field=page.locator('#field[data-busy=false]')
    await field.locator('canvas').waitFor()
    await page.waitForTimeout(610)
    await page.evaluate(()=>{
      const app=document.querySelector('#app')
      const deltas=[]
      let started,last
      const ctx=document.querySelector('#field canvas').getContext('2d')
      const clear=ctx.clearRect
      ctx.clearRect=function(...args){
        if(started&&app.classList.contains('busy')&&args[2]===this.canvas.width){
          const now=performance.now()
          if(last)deltas.push(now-last)
          last=now
        }
        return clear.apply(this,args)
      }
      const watch=new MutationObserver(()=>{
        if(app.classList.contains('busy')){
          if(!started)started=performance.now()
        }else if(started){
          window.report={ms:performance.now()-started,deltas,...document.querySelector('.board').dataset}
          watch.disconnect()
        }
      })
      watch.observe(app,{attributes:true,attributeFilter:['class']})
    })
    const box=await field.boundingBox()
    for(const i of pair)await page.touchscreen.tap(box.x+box.width*(i%8+.5)/8,box.y+box.height*(Math.floor(i/8)+.5)/8)
    await page.waitForFunction(()=>window.report)
    const {ms,deltas,particles,quality}=await page.evaluate(()=>window.report)
    ok(!errors.length&&deltas.length>0,errors.join('\n'))
    deltas.sort((a,b)=>a-b)
    const fps=Math.round(10000*deltas.length/deltas.reduce((a,b)=>a+b,0))/10
    console.log(JSON.stringify({name,ms:Math.round(ms),fps,p95:+deltas[Math.floor(.95*deltas.length)].toFixed(1),
      particles,quality,intervals:deltas.length}))
    await page.close()
  }
}finally{
  await browser?.close()
  server.httpServer.close()
}
