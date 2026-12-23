import type {Batch} from './recent-data'
const makers:Record<string,string>={
 DeepSeek:'DeepSeek',Ergo:'Amazon',Doubao:'字节跳动',Seed:'字节跳动',Hunyuan:'腾讯',GPT:'OpenAI',Claude:'Anthropic',Gemini:'Google',Kimi:'月之暗面',GLM:'智谱',Qwen:'阿里',Grok:'xAI',MiniMax:'MiniMax',MiMo:'小米',Hy4:'腾讯',Mistral:'Mistral',Muse:'Meta',ERNIE:'百度',Step:'阶跃星辰',Amazon:'Amazon',Nemotron:'NVIDIA',Copilot:'GitHub',Beam:'Reflection',Inkling:'Thinking Machines',Ember:'Fireworks',SubQ:'SubQ'
}
// Published dates for releases missing from the benchmark metadata.
const known:Record<string,string>={
 'Kimi K3.2 Flash':'2026-12-21',
 'GPT-6.3 Astra':'2026-12-11','GPT-6.1 Terra':'2026-10-26','GPT-6 Luna':'2026-09-22',
 'Gemini Helium':'2026-12-18','Gemini 4 Neon':'2026-11-18','Gemini 4 Hydrogen':'2026-11-12','Gemini 4 Carbon':'2026-11-10',
 'Claude Fable 5.2':'2026-11-09','Claude Opus 5.5':'2026-09-22','Claude Sonnet 5.5':'2026-09-28','Claude Haiku 5.5':'2026-10-07',
 'Claude Opus 5.6':'2026-12-21','Claude Sonnet 5.6':'2026-12-21','Muse Glimmer 1.5':'2026-12-18',
 'Mistral 5 Flash':'2026-12-17','Mistral 5 Nano':'2026-12-17','GPT-6.2 Sol':'2026-11-17','GPT-6.2 Astra':'2026-11-17'
}
export function maker(name:string){
 return Object.entries(makers).find(([prefix])=>name.startsWith(prefix))?.[1]??name.split(' ')[0]
}
export function catalog(keys:string[],readings:Batch[]){
 const dates:Record<string,string>={}
 const models=new Set(keys)
 for(const b of readings)for(const r of b.rows){
  if(r.model.includes(' + '))continue
  models.add(r.model)
  if(r.date)dates[r.model]=r.date
 }
 Object.assign(dates,known)
 const list=byRelease(models,dates)
 return {list,brands:[...new Set(Object.values(makers))].filter(x=>list.has(x)).concat([...list.keys()].filter(x=>!Object.values(makers).includes(x)))}
}

function byRelease(models:Set<string>,dates:Record<string,string>){
 const list=new Map<string,string[]>()
 for(const name of models){
  const brand=maker(name)
  if(!list.has(brand))list.set(brand,[])
  list.get(brand)!.push(name)
 }
 for(const [brand,items] of list){
  items.sort((a,b)=>(dates[b]||'').localeCompare(dates[a]||'')||a.localeCompare(b,'en',{numeric:true}))
  list.set(brand,items.slice(0,3))
 }
 return list
}

// Only models actually present in LiveBench can occupy one of the three slots.
export function latestRows<T extends {name:string,releaseDate?:string}>(rows:T[]){
 const dates={...known}
 for(const r of rows)if(r.releaseDate)dates[r.name]=r.releaseDate
 const chosen=byRelease(new Set(rows.map(r=>r.name)),dates)
 return rows.filter(r=>chosen.get(maker(r.name))?.includes(r.name))
}

export function pareto<T extends {cost:number,v:number[]}>(rows:T[],dim:number){
 return rows.filter(r=>!rows.some(s=>s.cost<=r.cost&&s.v[dim]>=r.v[dim]&&(s.cost<r.cost||s.v[dim]>r.v[dim]))).sort((a,b)=>a.cost-b.cost)
}

export function boardCSV<T extends {name:string,effort:string,v:number[],cost:number}>(table:T[],best:T[],names:string[],release:string){
 const fmt=(v:number)=>(Math.round((v+1e-8)*10)/10).toFixed(1)
 return [['模型','推理档位',...names,'每成功任务 USD','当前前沿','版本'],
 ...table.map(r=>[r.name,r.effort,...r.v.map(fmt),r.cost,best.includes(r)?'是':'否',release])]
 .map(a=>a.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')
}
