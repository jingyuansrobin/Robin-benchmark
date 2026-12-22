export const links=['https://artificialanalysis.ai/agents/coding-agents','https://www.tbench.ai/?version=4.1&efforts=all']
export type Reading={model:string,effort:string,agent:string,score:number,terminal:number|null,trials:number|null,cost:number|null,date:string}
export type Batch={rows:Reading[],checked:string,failed?:boolean,attempt?:number}
function array(raw:string,key:string){
 const p=raw.indexOf(key)
 if(p<0)throw Error('Missing source data')
 const start=p+key.length-1
 let depth=0,str=false
 for(let i=start;i<raw.length;i++){
  const c=raw[i]
  if(str&&c==='\\'){i++;continue}
  if(c==='"')str=!str
  if(!str&&c==='[')depth++
  if(!str&&c===']'&&!--depth)return JSON.parse(raw.slice(start,i+1)) as any[]
 }
 throw Error('Invalid source data')
}
export function extract(html:string,index:number):Reading[]{
 const raw=html.replaceAll('\\"','"')
 const rows:Reading[]=[]
 if(index===0){
  const main=array(raw,'"rows":['), other=array(raw,'"benchmarkRows":[')
  for(const a of [...main,...other]){
   if(!a?.display?.model||a.isUnavailable||a.indexComponentCount!==3||!Number.isFinite(a.indexScore))continue
   const tb=a.evals.find((e:any)=>e.datasetIndexName==='terminal-bench-v4')
   const label=a.display.model, suffix=label.match(/ \(([^()]*)\)$/)
   rows.push({model:suffix?label.slice(0,-suffix[0].length):label,effort:suffix?.[1].toLowerCase()||'未标注',agent:a.display.agent,
    score:a.indexScore*100,terminal:raw.includes('Terminal-Bench 4.1')&&Number.isFinite(tb?.mean?.reward)?tb.mean.reward*100:null,
    trials:tb?.safety?.attemptCount??null,cost:a.mean?.costUsd??null,date:''})
  }
 }else{
  const at=raw.indexOf('"title":"Terminal-Bench 4.1"')
  if(at<0)throw Error('Unverified version')
  for(const r of array(raw.slice(at),'"rows":[')){
   const m=r.metadata,v=r.metrics
   if(r.status!=='display'||!m?.model_display?.label||!Number.isFinite(v?.accuracy))continue
   const model=m.model_display.label.replace(/^(Opus|Sonnet|Haiku|Fable) /,'Claude $1 ')
   rows.push({model,effort:m.reasoning_effort||'未标注',agent:m.agent_display.label,score:v.accuracy,terminal:v.accuracy,
    trials:r.n_trials,cost:v.total_cost_usd>0&&r.n_trials>0?v.total_cost_usd/r.n_trials:null,date:m.date||''})
  }
 }
 const clean=rows.filter(x=>x.model&&x.agent&&x.score>=0&&x.score<=100)
 if(clean.length<10)throw Error('Incomplete source')
 return [...new Map(clean.map(x=>[JSON.stringify(x),x])).values()]
}

// Use exact names only. A new score or a new effort is not a release.
export function addReleaseDates(rows:{model:string,date:string}[],sources:Record<string,{models:Record<string,{name:string,release_date:string}>}>){
 const dates=new Map<string,string>()
 const wanted=new Set(rows.map(r=>r.model))
 for(const provider of Object.values(sources)){
  for(const m of Object.values(provider.models||{})){
   if(!wanted.has(m.name)||!/^\d{4}-\d{2}-\d{2}$/.test(m.release_date))continue
   const previous=dates.get(m.name)
   if(!previous||m.release_date<previous)dates.set(m.name,m.release_date)
  }
 }
 for(const r of rows)if(!r.date)r.date=dates.get(r.model)||''
}
