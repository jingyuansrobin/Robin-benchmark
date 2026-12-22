export type Row={model:string,name:string,score:number,cost:number|null,time:number|null,tokens:number|null,version:string,priced?:number,trials?:number}
export type Snapshot={checked:string,rows:Row[],failed?:boolean,attempt?:number,study?:string}
export const urls=['https://artificialanalysis.ai/agents/coding-agents/opencode','https://spreadsheetbench.github.io/data/leaderboard-v2-verified.json','https://spreadsheetbench.github.io/data/leaderboard-v2-verified-additional.json','https://frontierharness.org/api/live']
function num(x:any){return Number.isFinite(x)&&x>0?x:null}
function valid(rows:Row[]){
 const groups=rows.filter(r=>r.model&&r.name&&Number.isFinite(r.score)&&r.score>=0&&r.score<=100)
 return groups.filter(r=>groups.some(x=>x.model===r.model&&x.name!==r.name))
}
export function coding(html:string):Row[]{
 const raw=html.replaceAll('\\"','"'), start=raw.lastIndexOf('"comparisons":[{"modelSlug":')
 if(start<0)throw Error('No comparisons')
 const groups=JSON.parse(raw.slice(start+14,raw.indexOf(',"focusIds":',start)))
 return valid(groups.flatMap((g:any)=>g.rows.filter((x:any)=>!x.isUnavailable&&x.display.model===g.modelName&&x.model?.suffix==='Max'&&x.mean&&x.indexComponentCount===3).map((x:any)=>{
 const versions=Object.values(x.versions??{}).flatMap((v:any)=>[v.min?.version,v.max?.version]).filter(Boolean)
 return {model:g.modelName,name:x.display.agent,score:x.mean.reward*100,cost:num(x.mean.costUsd),time:num(x.mean.agentWallTimeSec/60),tokens:num(x.mean.outputTokens),version:[...new Set(versions)].join(' / ')}
 })))
}
export function sheets(base:any[],extra:any[]):Row[]{
 return valid([...base,...extra].filter(x=>x.model&&x.effort&&x.scaffold).map(x=>({
 model:x.model+' ('+x.effort+')',name:x.scaffold+(x.provider?' · '+x.provider:''),score:x.score,
 cost:num(x.cost_per_task)??(x.cost_tasks_reported===247?num(x.total_cost_usd/247):null),
 time:num(x.minutes_per_task),tokens:num(x.output_tokens_per_task)??(x.output_token_tasks_reported===247?num(x.output_tokens/247):null),version:''})))
}
export function guard(rows:Row[],old:Row[]){
 if(!rows.length||rows.length<old.length*.8||new Set(rows.map(r=>r.model+'|'+r.name)).size!==rows.length||rows.filter(x=>x.cost).length<old.filter(x=>x.cost).length*.8)throw Error('Incomplete data')
}

// FrontierHarness counts audited lookups as failed attempts. Time, token and
// price means weight tasks equally even when a trial has no recorded price.
export function frontier(feed:any){
 const {models,harnesses,tasks,attempts,settings,finished_fields,finished,outcomes}=feed
 if(!feed.complete||!settings.dataset.startsWith('frontier-harness-eval@')||
    settings.tasks!==tasks.length||!tasks.length||attempts!==settings.attempts||
    !Number.isInteger(attempts)||attempts<1||settings.provider.length!==1||
    settings.effort.length!==1||harnesses.length<2)throw Error('Incomplete or mixed study')
 const f:Record<string,number>=Object.fromEntries(finished_fields.map((key:string,i:number)=>[key,i]))
 for(const key of ['model','harness','task','attempt','outcome','lookup','cost_usd','run_seconds','output_tokens']){
  if(!Number.isInteger(f[key]))throw Error('Changed trial schema')
 }
 const n=tasks.length, h=harnesses.length
 const cells=Array.from({length:models.length*h},()=>Array.from({length:n},()=>new Map<number,any[]>()))
 for(const trial of finished){
  const m=trial[f.model],a=trial[f.harness],t=trial[f.task],k=trial[f.attempt]
  const outcome=outcomes[trial[f.outcome]]
  if(outcome==='infra')continue
  const bucket=cells[m*h+a]?.[t]
  if(!bucket||a<0||a>=h||!Number.isInteger(k)||k<1||k>attempts||bucket.has(k)||
    !['pass','fail','timeout'].includes(outcome))throw Error('Unexpected trial')
  bucket.set(k,trial)
 }
 const rows:Row[]=[]
 for(const [i,cell] of cells.entries()){
  if(cell.some(b=>b.size!==attempts))throw Error('Missing attempts')
  const m=models[Math.floor(i/h)],a=harnesses[i%h]
  if(!m.label||!a.label||m.provider!==settings.provider[0]||m.effort!==settings.effort[0])throw Error('Mixed configuration')
  const groups=cell.map(b=>Array.from(b.values())),all=groups.flat()
  function mean(key:string){
   let sum=0,count=0
   for(const trials of groups){
    const values=trials.map(r=>r[f[key]]).filter(x=>Number.isFinite(x)&&x>=0)
    if(values.length){sum+=values.reduce((s,x)=>s+x,0)/values.length;count++}
   }
   return count?sum/count:null
  }
  const seconds=mean('run_seconds')
  rows.push({model:m.label+' ('+m.effort+')',name:a.label,version:a.version||'',
   score:100*all.filter(r=>outcomes[r[f.outcome]]==='pass'&&!r[f.lookup]).length/all.length,
   cost:mean('cost_usd'),time:seconds===null?null:seconds/60,tokens:mean('output_tokens'),
   priced:all.filter(r=>Number.isFinite(r[f.cost_usd])).length,trials:all.length})
 }
 const study=[settings.dataset.split('@')[1],settings.provider[0],n+' 题 × '+attempts+' 次'].join(' · ')
 return {study,rows}
}
