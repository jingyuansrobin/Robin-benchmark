import {env} from 'cloudflare:workers'
import seed from '../../harness-seed.json'
import {urls,frontier,coding,sheets,guard,type Snapshot} from '../../harness-data'
async function get(i:number){
 const response=await fetch(urls[i],{redirect:'error',signal:AbortSignal.timeout(18000)})
 if(!response.ok)throw Error('Source unavailable '+response.status)
 return response.text()
}
async function load(i:number):Promise<Snapshot>{
 const key='harness-v1-'+i+'.json',bucket=env.BUCKET!
 const saved=await (await bucket.get(key))?.json<Snapshot>()
 const old=saved??seed[i],now=Date.now()
 if(saved&&now-(saved.attempt??0)<(saved.failed?1800000:21600000))return saved
 let next:Snapshot
 try{
 const result=i===2?frontier(JSON.parse(await get(3))):{rows:i===1?sheets(JSON.parse(await get(1)),JSON.parse(await get(2))):coding(await get(0))}
 const {rows}=result
 guard(rows,old.rows)
 next={checked:new Date().toISOString(),...result,attempt:now}
 }catch(error){console.warn('Harness sync',i,error instanceof Error?error.message.slice(0,100):'failed');next={...old,failed:true,attempt:now}}
 await bucket.put(key,JSON.stringify(next))
 return next
}
export async function GET(){
 return Response.json(await Promise.all([0,1,2].map(i=>load(i).catch(()=>({...seed[i],failed:true})))),{headers:{'cache-control':'no-store'}})
}
