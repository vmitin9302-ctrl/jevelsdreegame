import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const notices = ['LICENSE','docs/art/Alegreya-OFL.txt','docs/art/Nunito-OFL.txt']
writeFileSync('dist/LICENSES.txt',notices.map(path=>readFileSync(path,'utf8')).join('\n\n'))

const worker = readFileSync('tools/sw.js','utf8')
const files = readdirSync('dist',{ recursive:true })
  .filter(name=>name!=='sw.js' && statSync(join('dist',name)).isFile())
  .map(name=>'./'+name.replaceAll('\\','/')).sort()
const hash = createHash('sha256').update(worker)
let bytes = 0
for (const name of files) {
  const data = readFileSync(join('dist',name))
  bytes += data.length
  hash.update(name).update(data)
}
const build = hash.digest('hex').slice(0,16)
writeFileSync('dist/sw.js', `const build='${build}', files=${JSON.stringify(files)}\n${worker}`)
console.log(`Офлайн · файлов ${files.length}, ${(bytes/1048576).toFixed(2)} МиБ`)
