import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {strictEqual,ok} from 'node:assert/strict'

const url=process.env.PLAY_URL??'https://vmitin9302-ctrl.github.io/jevelsdreegame/'
const files=['','sw.js','manifest.webmanifest','about/','about/trailer.mp4']
for(const path of files){
  const response=await fetch(new URL(path,url),{method:'HEAD',signal:AbortSignal.timeout(20000)})
  const type=response.headers.get('content-type')??''
  console.log(response.status,path||'/',type)
  ok(response.ok)
  ok(type.includes(path.endsWith('js')?'javascript':path.endsWith('mp4')?'video/mp4':path.endsWith('manifest')?'json':'html')||
    path.endsWith('manifest')&&type.includes('manifest'))
}
const text=await (await fetch(new URL('sw.js',url),{signal:AbortSignal.timeout(20000)})).text()
ok(text.includes('jevels-dree-')&&!text.includes('./about/'))
if(process.env.RELEASE_DIST){
  const expected=readFileSync(join(process.env.RELEASE_DIST,'sw.js'),'utf8')
  strictEqual(text.split('\n')[0]===expected.split('\n')[0],true,'Deployed cache version differs from the release archive')
}
const result=spawnSync(process.execPath,['node_modules/@playwright/test/cli.js','test',
  '--grep','меню, отмена|PWA запускает|публичное обращение|страница игры','--timeout=90000','--output=test-results/live'],
  {env:{...process.env,PLAY_URL:url},stdio:'inherit'})
if(result.error)throw result.error
process.exitCode=result.status??1
