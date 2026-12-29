import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const notices = ['LICENSE','node_modules/phaser/LICENSE.md','node_modules/eventemitter3/LICENSE','docs/art/Alegreya-OFL.txt','docs/art/Nunito-OFL.txt']
writeFileSync('dist/LICENSES.txt',notices.map(path=>readFileSync(path,'utf8')).join('\n\n'))

// The separate promotional page shares the game's self-hosted font files.
const fonts=readdirSync('dist/assets').filter(f=>/^(alegreya|nunito)-(cyrillic|latin)-.*woff2$/.test(f))
const faces=fonts.map(name=>{
  const title=name.startsWith('alegreya')
  const script=name.includes('-cyrillic-')?'U+0400-052F,U+2116':'U+0000-00FF,U+2000-206F'
  return `@font-face{font-family:${title?'Alegreya':'Nunito'};src:url("../assets/${name}") format("woff2");font-display:swap;font-weight:${title?'800':'200 1000'};unicode-range:${script}}`
})
const pageCSS='dist/about/page.css'
writeFileSync(pageCSS,readFileSync(pageCSS,'utf8').replace('/* Local fonts */',faces.join('\n')))
const worker = readFileSync('tools/sw.js','utf8')
const files = readdirSync('dist',{ recursive:true })
  .filter(name=>!/^about[\\/]/.test(name)&&name!=='sw.js' && statSync(join('dist',name)).isFile())
  .map(name=>'./'+name.replaceAll('\\','/')).sort()
const hash = createHash('sha256').update(worker)
let bytes = 0
for (const name of files) {
  const data = readFileSync(join('dist',name))
  bytes += data.length
  hash.update(name).update(data)
}
const build = hash.digest('hex').slice(0,16)
const essential=/^\.\/(index\.html|manifest\.webmanifest|assets\/(index-[^/]+\.(?:js|css)|[^/]+\.woff2|level\.worker-[^/]+\.js|art\/(?:valley|logo|buttons|panel|friends|icons|gems|riddles|arrival|revival)\.webp))$/
const shell=files.filter(name=>essential.test(name))
const initial=shell.reduce((n,f)=>n+statSync(join('dist',f)).size,0)
if(initial>4_000_000||bytes>15_000_000)throw Error('Release size budget exceeded')
writeFileSync('dist/sw.js', `const build='${build}', shell=${JSON.stringify(shell)}, files=${JSON.stringify(files)}\n${worker}`)
console.log(`Старт · файлов ${shell.length}, ${initial} байт. Полный пакет ${bytes} байт`)
console.log(`Офлайн · файлов ${files.length}, ${(bytes/1048576).toFixed(2)} МиБ`)
