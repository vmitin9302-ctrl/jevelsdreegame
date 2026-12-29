import {chromium} from '@playwright/test'
import {preview} from 'vite'
let bytes=0
const paths=[]
const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:4190,strictPort:true},plugins:[{
  name:'byte-counter',
  configurePreviewServer(s){
    s.middlewares.use((req,res,next)=>{
      res.on('finish',()=>{
        const size=Number(res.getHeader('content-length')??0)
        if(res.statusCode===200){
          bytes+=size
          paths.push(req.url)
        }
      })
      next()
    })
  }
}]})
let browser
try{
  browser=await chromium.launch({channel:process.env.PLAY_CHANNEL})
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  await page.goto('http://127.0.0.1:4190/')
  await page.locator('[data-do="skip"]').waitFor()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>document.fonts.ready).then(()=>true))
  await page.waitForTimeout(1000)
  console.log({bytes,requests:paths.length,repeated:paths.filter((p,i)=>paths.indexOf(p)!==i)})
  if(!bytes||bytes>4_000_000||paths.some(p=>/audio|pets|farm|place|view-/.test(p)))throw Error('Cold load budget')
}finally{await browser?.close();server.httpServer.close()}
