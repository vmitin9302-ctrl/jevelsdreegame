// build and files are injected from the finished Vite output.
const prefix = 'jevels-dree-'
const current = prefix + build

self.addEventListener('install', event => {
  const requests = files.map(file=>new Request(file,{cache:'reload'}))
  event.waitUntil(caches.open(current).then(cache=>cache.addAll(requests)))
})

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys
    .filter(key=>key.startsWith(prefix) && key!==current)
    .map(key=>caches.delete(key)))).then(()=>self.clients.claim()))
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

async function cached(request) {
  const cache = await caches.open(current)
  const key = request.mode==='navigate' ? './index.html' : request
  // Only immutable files of this build are stored here. Preloads and
  // module requests can carry different Origin headers for the same file.
  const hit = await cache.match(key,{ignoreSearch:true,ignoreVary:true})
  if (!hit) return fetch(request)
  const range = request.headers.get('Range')?.match(/^bytes=(\d*)-(\d*)$/)
  return range && /\.(mp3|m4a)$/.test(new URL(request.url).pathname) ? audioSlice(hit,range) : hit
}

self.addEventListener('fetch', event => {
  const request=event.request
  if (request.method==='GET' && request.url.startsWith(self.registration.scope))
    event.respondWith(cached(request))
})

self.addEventListener('message',event=>{
  if(event.data==='activate') event.waitUntil(self.skipWaiting())
})
