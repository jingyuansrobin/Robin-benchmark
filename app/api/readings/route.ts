import {env} from 'cloudflare:workers'
import {addReleaseDates,extract,links,type Batch} from '../../recent-data'
import seed from '../../recent-seed.json'
async function refresh(i:number):Promise<Batch>{
 const key='harness-readings-v1-'+i+'.json',bucket=env.BUCKET!
 const saved=await (await bucket.get(key))?.json<Batch>()
 const old=saved??seed[i],attempt=Date.now()
 if(saved&&attempt-(saved.attempt??0)<(saved.failed?1800000:21600000))return saved
 let next:Batch
 try{
  const response=await fetch(links[i],{redirect:'error',signal:AbortSignal.timeout(18000)})
  if(!response.ok)throw Error('Source '+response.status)
  const rows=extract(await response.text(),i)
  if(rows.length<old.rows.length*.8)throw Error('Partial update')
  if(i===0){
   try{
    const source=await fetch('https://models.dev/api.json',{redirect:'error',signal:AbortSignal.timeout(7000)})
    if(source.ok)addReleaseDates(rows,await source.json() as Parameters<typeof addReleaseDates>[1])
   }catch{console.warn('Release dates unavailable')}
   const prior=new Map(old.rows.map(r=>[r.model,r.date]))
   for(const r of rows)if(!r.date)r.date=prior.get(r.model)||''
  }
  next={rows,attempt,checked:new Date().toISOString()}
 }catch(err){console.warn('Harness readings',i,String(err).slice(0,90));next={...old,failed:true,attempt}}
 await bucket.put(key,JSON.stringify(next))
 return next
}
export async function GET(){
 return Response.json(await Promise.all([0,1].map(i=>refresh(i).catch(()=>({...seed[i],failed:true})))),{headers:{'cache-control':'no-store'}})
}
