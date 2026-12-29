import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {analyse} from './study.ts'

const dir=process.argv[2]
const files=dir?readdirSync(dir).filter(f=>f.endsWith('.json')):[]
if(!files.length)console.log('Нет наблюдений. Передайте путь к папке с JSON из инструкции docs/PLAYTEST.md.')
else console.log(JSON.stringify(analyse(files.map(file=>JSON.parse(readFileSync(join(dir,file),'utf8')))),null,2))
