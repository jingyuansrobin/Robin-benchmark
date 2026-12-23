import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {seed} from '../app/seed.ts'
import {liveBoard,aaUrl,getText,parseKimi} from '../app/livebench.ts'
const dir=process.argv[2]
const get=dir?async url=>{
 const path=new URL(url).pathname
 return readFileSync(dir+'/'+(url===aaUrl?'kmodel':path==='/'?'lbh':path.endsWith('.js')?'lbjs':path.split('/').pop()),'utf8')
}:getText
const files=new Map()
const board=await liveBoard(seed,async url=>{
 const text=await get(url)
 files.set(url,text)
 return text
})
assert.ok(board.rows.every(r=>r.scores.length===5&&r.cost>0))
const aa=await get(aaUrl)
const kimi=parseKimi(aa)
assert.throws(()=>parseKimi(aa.replaceAll('Kimi K3.2 Flash','Kimi K3.1 Pro')))
assert.throws(()=>parseKimi(aa.replaceAll('Terminal-Bench 4.1','Terminal-Bench 5')))
for(const suffix of ['cost.csv','breakdown.json','categories.json','table.csv']){
 await assert.rejects(liveBoard(seed,async url=>url.includes(suffix)?'':files.get(url)))
}
await assert.rejects(liveBoard({...seed,release:'2099-01-01'},async url=>files.get(url)))
await assert.rejects(liveBoard(seed,async url=>url.includes('breakdown.json')?files.get(url).replaceAll('Table join','Other'):files.get(url)))
assert.equal(files.size,6)
console.log(board.release,board.rows.length,kimi)
