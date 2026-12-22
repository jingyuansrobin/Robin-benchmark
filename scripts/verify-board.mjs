import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {latestRows, maker, pareto, boardCSV} from '../app/catalog.ts'
import {seed} from '../app/seed.ts'
const input=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):seed
const kept=latestRows(input.rows)
for(const name of new Set(kept.map(r=>maker(r.name))))assert.ok(new Set(kept.filter(r=>maker(r.name)===name).map(r=>r.name)).size<=3)
const fixture=[1,3,4,2,4].map((n,i)=>({name:'GPT-test-'+n,effort:String(i),releaseDate:'2026-01-0'+n}))
assert.deepEqual(latestRows(fixture).map(r=>r.effort),['1','2','3','4'])
for(const w of [[35,25,20,20],[0,100,0,0]]){
 const rows=kept.map(r=>({...r,v:[w.reduce((s,v,i)=>s+v*r.scores[i],0)/100,...r.scores]}))
 for(const list of [rows,rows.filter(r=>!r.effort.includes('*')),rows.filter(r=>r.effort==='max')]){
  const counts=[]
  for(let d=0;d<6;d++){
   const expected=[]
   let best=-Infinity
   for(const r of list.slice().sort((a,b)=>a.cost-b.cost||b.v[d]-a.v[d])){
    if(r.v[d]>best||(r.v[d]===best&&expected.at(-1)?.cost===r.cost)){expected.push(r);best=r.v[d]}
   }
   const front=pareto(list,d)
   assert.deepEqual(front,expected)
   counts.push(front.length)
   const lines=boardCSV(list,front,[],input.release).split('\r\n').slice(1)
   assert.equal(lines.length,list.length)
   assert.equal(lines.filter(line=>line.includes(',"是",')).length,expected.length)
  }
  if(list===rows)console.log(w,input.rows.length,'->',rows.length,counts)
 }
}
