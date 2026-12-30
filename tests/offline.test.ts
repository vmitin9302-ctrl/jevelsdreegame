import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { expect,test,vi } from 'vitest'

const source=readFileSync('tools/sw.js','utf8')
const file='https://example.test/game/track.mp3'
const partial=(range:string,body='abcd')=>new Response(body,{
  status:206,headers:{'Content-Range':range,'Content-Type':'audio/mpeg'}
})

function worker(fetch:typeof globalThis.fetch){
  const contents=new Map<string,Response>()
  const cache={
    match:(key:string)=>contents.get(key)?.clone(),
    keys:()=>[...contents.keys()].map(url=>({url})),
    put:(key:string,r:Response)=>{
      if(r.status!==200)throw Error('Unexpected status')
      contents.set(key,r)
    }
  }
  const script=runInNewContext(source+'\n;({populate,cached})',{
    URL,Headers,Response,fetch,caches:{open:()=>cache},
    files:[file],build:'sample',self:{registration:{scope:'https://example.test/game/'},addEventListener(){}}
  })
  const postMessage=vi.fn()
  return {
    contents,postMessage,pack:()=>script.populate({postMessage},true),
    slice:():Promise<Response>=>script.cached(file,{headers:new Headers({Range:'bytes=1-2'})})
  }
}

test('a 206 covering every byte is stored once and works offline with Range',async()=>{
  const fetch=vi.fn(async()=>partial('bytes 0-3/4'))
  const w=worker(fetch)
  await w.pack()
  expect(w.postMessage).toHaveBeenLastCalledWith({ready:true})
  expect(w.contents.get(file)?.headers.has('Content-Range')).toBe(false)
  const slice=await w.slice()
  expect(slice.status).toBe(206)
  expect(slice.headers.get('Content-Range')).toBe('bytes 1-2/4')
  expect(await slice.text()).toBe('bc')
  expect(fetch).toHaveBeenCalledTimes(1)
})

test('a real fragment is replaced by a complete response before caching',async()=>{
  const fetch=vi.fn().mockResolvedValueOnce(partial('bytes 1-2/4','bc')).mockResolvedValueOnce(new Response('abcd'))
  const w=worker(fetch)
  await w.pack()
  expect(fetch).toHaveBeenCalledTimes(2)
  expect(await w.contents.get(file)?.text()).toBe('abcd')
  expect(w.postMessage).toHaveBeenLastCalledWith({ready:true})
})

test('a truncated body followed by another fragment cannot mark the pack ready',async()=>{
  const fetch=vi.fn(async()=>partial('bytes 0-3/4','ab'))
  const w=worker(fetch)
  await expect(w.pack()).rejects.toThrow('Incomplete download')
  expect(fetch).toHaveBeenCalledTimes(2)
  expect(w.contents.size).toBe(0)
  expect(w.postMessage).not.toHaveBeenCalled()
})
