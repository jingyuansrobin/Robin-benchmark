import {env} from 'cloudflare:workers'
import {seed} from '../../seed'
import {addReleaseDates} from '../../recent-data'
import {aaUrl,liveBoard,parseKimi,getText,type Board} from '../../livebench'

type Status={checked:string,attempt?:number,failed?:boolean}
type Snapshot=Board & Status & {kimi:typeof seed.kimi & Status}
const key='robin-verified-v2.json'
const due=(s:Status)=>!s.attempt||Date.now()-s.attempt>(s.failed?1800000:21600000)

async function refresh<T extends Status>(old:T,update:()=>Promise<Partial<T>>,source:string):Promise<T>{
 if(!due(old))return old
 const attempt=Date.now()
 try{
  const data=await update()
  return {...old,...data,attempt,checked:new Date().toISOString(),failed:false}
 }catch(err){
  console.warn(source,err instanceof Error?err.message.slice(0,100):'unavailable')
  return {...old,attempt,failed:true}
 }
}
async function load():Promise<Snapshot>{
 const bucket=env.BUCKET!
 const saved=await bucket.get(key)
 const old=await saved?.json<Snapshot>()??seed as Snapshot
 if(!due(old)&&!due(old.kimi))return old
 const [board,kimi]=await Promise.all([
  refresh<Snapshot>(old,async()=>{
   const next=await liveBoard(old)
   const dates=next.rows.map(r=>({model:r.name,date:r.releaseDate||''}))
   try{
    addReleaseDates(dates,JSON.parse(await getText('https://models.dev/api.json')))
    next.rows.forEach((r,i)=>{if(dates[i].date)r.releaseDate=dates[i].date})
   }catch{console.warn('Using known model release dates')}
   return next
  },'LiveBench'),
  refresh(old.kimi,async()=>parseKimi(await getText(aaUrl)),'Artificial Analysis')
 ])
 const next={...board,kimi}
 // Concurrent readers may refresh the same revision. Only the first can replace it.
 const written=await bucket.put(key,JSON.stringify(next),{onlyIf:saved?{etagMatches:saved.etag}:{etagDoesNotMatch:'*'}})
 if(!written)return await (await bucket.get(key))?.json<Snapshot>()??old
 return next
}
export async function GET(){
 const data=await load()
 return Response.json(data,{headers:{'cache-control':'no-store'}})
}
// Public clients never provide scores or choose a source.
export function POST(){return new Response(null,{status:405,headers:{Allow:'GET'}})}
