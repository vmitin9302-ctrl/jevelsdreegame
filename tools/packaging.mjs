import {deepStrictEqual,equal,ok} from 'node:assert'
import {readFileSync as read,readdirSync,existsSync} from 'node:fs'
const records=JSON.parse(read('docs/art/asset-manifest.json','utf8'))
const assets=new Set(records.map(item=>item.file))
equal(assets.size,records.length)
for(const file of assets)ok(existsSync(file),file)
for(const name of readdirSync('public/assets/art'))ok(assets.has('public/assets/art/'+name),name)
for(const [name,pkg] of [['Alegreya','@fontsource/alegreya'],['Nunito','@fontsource-variable/nunito']]){
  const license=read('docs/art/'+name+'-OFL.txt','utf8').replaceAll('\r','')
  equal(license,read('node_modules/'+pkg+'/LICENSE','utf8').replaceAll('\r',''))
  ok(read('dist/LICENSES.txt','utf8').replaceAll('\r','').includes(license))
}
const icon=read('store/icon-512.png'),cover=read('store/feature-1024x500.png')
const spec=b=>[b.readUInt32BE(16),b.readUInt32BE(20),b[24],b[25]]
deepStrictEqual(spec(icon),[512,512,8,6])
ok(icon.length<=1024*1024)
deepStrictEqual(spec(cover),[1024,500,8,2])
const screens=readdirSync('store/screens').filter(f=>f.endsWith('.jpg'))
equal(screens.length,8)
for(const file of screens){
  const image=read('store/screens/'+file)
  equal(image.readUInt16BE(0),0xffd8)
  const start=[0xc0,0xc2].map(id=>image.indexOf(Buffer.from([255,id]))).find(i=>i>=0)
  ok(start>0,file)
  deepStrictEqual([image.readUInt16BE(start+7),image.readUInt16BE(start+5)],[1080,1920])
  ok(image.length<8_000_000)
}
const sw=read('dist/sw.js','utf8')
ok(!sw.includes('./about/'))
ok(read('dist/about/trailer.mp4').includes('avc1'))
ok(read('dist/about/page.css','utf8').includes('@font-face'))
console.log('Verified',assets.size,'art sources, fonts, icon, banner, trailer and',screens.length,'screenshots')
