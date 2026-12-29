import { words as t } from '../content/ru'
import { button } from './components'

export function offline(root:HTMLElement) {
  let label=t.noOffline,waiting:ServiceWorker|null=null
  function report(text:string) {
    label=text
    const node=root.querySelector('#offline')
    if(node)node.textContent=text
  }
  function announce() {
    if(waiting && root.querySelector('.home,.farm,.chapters')&&!root.querySelector('.overlay,.update'))
      root.insertAdjacentHTML('beforeend',button('update',t.update,'plum update'))
  }
  if(import.meta.env.PROD && 'serviceWorker' in navigator) {
    report(t.caching)
    void navigator.serviceWorker.register('./sw.js').then(reg=>{
      const check=()=>{
        if(reg.waiting&&navigator.serviceWorker.controller){ waiting=reg.waiting; announce() }
      }
      check()
      reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',check))
      return navigator.serviceWorker.ready
    }).then(()=>report(t.cached)).catch(()=>report(t.noOffline))
  }
  return {
    status:()=>label,announce,
    apply:()=>{
      navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
      waiting?.postMessage('activate')
    }
  }
}
