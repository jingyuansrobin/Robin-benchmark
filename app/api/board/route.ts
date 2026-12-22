import {env} from 'cloudflare:workers'
import {seed} from '../../seed'
import {z} from 'zod'
import {addReleaseDates} from '../../recent-data'
const key='bench-v1.json'
type Board=Omit<typeof seed,'rows'>&{rows:(typeof seed.rows[number]&{releaseDate?:string})[]}
async function read():Promise<Board>{return await (await env.BUCKET!.get(key))?.json<Board>()||seed}
export async function GET(){return Response.json(await read(),{headers:{'cache-control':'no-store'}})}
export async function POST(req:Request){
 if(!process.env.ROBIN_SYNC_KEY||req.headers.get('x-robin')!==process.env.ROBIN_SYNC_KEY||!req.headers.get('content-type')?.includes('application/json'))return new Response(null,{status:403})
 const old=await read(),body=await req.json() as any
 const check=z.object({release:z.string().date(),rows:z.array(z.object({name:z.string().trim().min(1).max(120).regex(/^[^=+@\-\n\r]/),releaseDate:z.string().date().optional(),effort:z.string().max(24),cost:z.number().positive().max(10000),scores:z.array(z.number().min(0).max(100)).length(5)})).min(10).max(1200)})
 const p=check.safeParse(body.checkOnly&&body.release===old.release?old:body)
 if(!p.success||p.data.release<old.release||new Set(p.data.rows.map(r=>r.name+'|'+r.effort)).size!==p.data.rows.length||p.data.rows.length<old.rows.length*.8)return Response.json({error:'Check release or incomplete rows'},{status:422})
 const prior=new Map(old.rows.map(r=>[r.name,r.releaseDate]))
 const releases=p.data.rows.map(r=>({model:r.name,date:r.releaseDate||prior.get(r.name)||''}))
 if(releases.some(r=>!r.date)){
  try{
   const res=await fetch('https://models.dev/api.json',{redirect:'error',signal:AbortSignal.timeout(7000)})
   if(res.ok)addReleaseDates(releases,await res.json() as Parameters<typeof addReleaseDates>[1])
  }catch{console.warn('Using saved release dates')}
 }
 const rows=p.data.rows.map((r,i)=>({...r,releaseDate:releases[i].date||undefined}))
 const next={...p.data,rows,checked:new Date().toISOString()}
 await env.BUCKET!.put(key,JSON.stringify(next))
 return Response.json({checked:next.checked,release:next.release,count:next.rows.length})
}
