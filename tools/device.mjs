import {preview} from 'vite'
import {readdirSync,readFileSync} from 'node:fs'
const worker=readdirSync('dist/assets').find(name=>/^level\.worker-.*\.js$/.test(name))
if(!worker)throw Error('Run npm run build first')
const html=readFileSync('tools/device.html','utf8').replace('WORKER_PATH','./assets/'+worker)
await preview({configFile:false,preview:{host:'127.0.0.1',port:4195,strictPort:true},plugins:[{
  name:'probe',
  configurePreviewServer(server){
    server.middlewares.use('/check',(_req,res)=>{
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
      res.end(html)
    })
  }
}]})
console.log('http://127.0.0.1:4195/check')
