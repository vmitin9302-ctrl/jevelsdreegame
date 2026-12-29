import { words as t } from '../content/ru'
import { button } from './components'

export function offline(root:HTMLElement) {
  let label=t.noOffline,waiting:ServiceWorker|null=null,current:ServiceWorker|null=null
  let ready=false,busy=false
  const controls=()=>`<small id="offline">${label}</small>${current&&!ready&&!busy?button('download',t.download,'wood'):''}`
  function refresh() {
    const node=root.querySelector('#pack')
    if(node)node.innerHTML=controls()
  }
  function announce() {
    if(waiting && root.querySelector('.home,.farm,.chapters')&&!root.querySelector('.overlay,.update'))
      root.insertAdjacentHTML('beforeend',button('update',t.update,'plum update'))
  }
  function query(download=false) {
    if(!current||busy)return
    const {port1,port2}=new MessageChannel()
    busy=true
    if(download)label=t.caching
    refresh()
    let timeout=0
    function finish(ok:boolean,failed=false) {
      window.clearTimeout(timeout)
      port1.close()
      ready=ok
      busy=false
      label=ok?t.cached:failed?t.downloadFailed:t.partial
      refresh()
    }
    const reset=()=>{
      window.clearTimeout(timeout)
      timeout=window.setTimeout(()=>finish(false,true),60000)
    }
    port1.onmessage=({data})=>{
      if(data.done){
        reset()
        label=t.caching+' '+data.done+' / '+data.total
        refresh()
      }else finish(data.ready===true,data.failed)
    }
    reset()
    current.postMessage(download?'pack':'status',[port2])
  }
  if(import.meta.env.PROD&&'serviceWorker' in navigator){
    label=t.caching
    void navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
      const check=()=>{
        if(reg.waiting&&navigator.serviceWorker.controller){waiting=reg.waiting;announce()}
      }
      check()
      reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',check))
      return navigator.serviceWorker.ready
    }).then(reg=>{current=reg.active;query()}).catch(()=>{label=t.noOffline;refresh()})
  }
  return {
    controls,announce,download:()=>query(true),
    apply:()=>{
      if(!waiting)return
      navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
      waiting.postMessage('activate')
    }
  }
}
