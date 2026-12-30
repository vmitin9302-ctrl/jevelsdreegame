// Build, shell and files are injected by tools/precache.mjs.
const prefix='jevels-dree-',current=prefix+build
const absolute=name=>new URL(name,self.registration.scope).href
const catalog=new Set(files.map(absolute))
const documentURL=absolute('./index.html')

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(current).then(cache=>cache.addAll(
    shell.map(file=>new Request(file,{cache:'no-cache'})))))
})
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys
    .filter(k=>k.startsWith(prefix)&&k!==current).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
})

// HTML audio may request just part of the cached track.
async function audioSlice(response, range) {
  const bytes = await response.arrayBuffer()
  const length = bytes.byteLength
  const start = range[1] ? Number(range[1]) : Math.max(0,length-Number(range[2]))
  const end = range[1] && range[2] ? Math.min(length-1,Number(range[2])) : length-1
  if (start>end) return new Response(null,{status:416,headers:{'Content-Range':`bytes */${length}`}})
  return new Response(bytes.slice(start,end+1),{status:206,headers:{
    'Content-Type':response.headers.get('Content-Type')||'audio/mpeg', 'Accept-Ranges':'bytes',
    'Content-Range':`bytes ${start}-${end}/${length}`, 'Content-Length':String(end-start+1)
  }})
}

// A media request can leave a 206 in the HTTP cache even for a fetch without
// Range. Cache Storage only accepts a full response. Never save a fragment.
async function wholeFile(key){
  const response=await fetch(key,{cache:'no-cache'})
  if(response.status!==206)return response
  const range=response.headers.get('Content-Range')?.match(/^bytes 0-(\d+)\/(\d+)$/)
  if(range&&Number(range[1])+1===Number(range[2])&&!response.headers.has('Content-Encoding')){
    const bytes=await response.arrayBuffer()
    if(bytes.byteLength===Number(range[2])){
      const headers=new Headers(response.headers)
      headers.delete('Content-Range')
      headers.set('Content-Length',String(bytes.byteLength))
      return new Response(bytes,{headers})
    }
  }
  const url=new URL(key)
  url.searchParams.set('full',build)
  const full=await fetch(url,{cache:'no-store'})
  if(full.status!==200)throw Error('Incomplete download')
  return full
}

async function cached(key,request){
  const cache=await caches.open(current)
  let response=await cache.match(key,{ignoreVary:true})
  if(!response){
    response=await wholeFile(key)
    if(response.ok&&response.status===200){
      try { await cache.put(key,response.clone()) } catch { /* A full disk should not interrupt online play. */ }
    }
  }
  const range=request.headers.get('Range')?.match(/^bytes=(\d*)-(\d*)$/)
  return response.ok&&range&&/\.(mp3|m4a)$/.test(key)?audioSlice(response,range):response
}
self.addEventListener('fetch',event=>{
  const r=event.request
  if(r.method!=='GET')return
  const url=new URL(r.url)
  url.search=''
  const key=url.href===self.registration.scope?documentURL:url.href
  if(catalog.has(key))event.respondWith(cached(key,r))
})

async function populate(port,download){
  const cache=await caches.open(current)
  const missing=async()=>{
    const have=new Set((await cache.keys()).map(r=>r.url))
    return [...catalog].filter(k=>!have.has(k))
  }
  const list=await missing()
  let done=catalog.size-list.length
  if(download){
    async function fill(){
      while(list.length){
        const key=list.pop()
        const response=await wholeFile(key)
        if(!response.ok||response.status!==200)throw Error('cache')
        await cache.put(key,response)
        port.postMessage({done:++done,total:catalog.size})
      }
    }
    await Promise.all(Array.from({length:4},fill))
  }
  port.postMessage({ready:(await missing()).length===0})
}

self.addEventListener('message',event=>{
  if(event.data==='activate')event.waitUntil(self.skipWaiting())
  if(event.data==='pack'||event.data==='status'){
    const port=event.ports[0]
    event.waitUntil(populate(port,event.data==='pack').catch(()=>port.postMessage({failed:true})))
  }
})
