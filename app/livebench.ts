// Read only published assets. Never run JavaScript supplied by the leaderboard.
const origin='https://livebench.ai/'
export const aaUrl='https://artificialanalysis.ai/models/kimi-k3-2-flash'
export type BoardRow={name:string,effort:string,cost:number,scores:number[],releaseDate?:string}
export type Board={release:string,rows:BoardRow[]}
const dimensions:Record<string,Record<string,number>>={
 Coding:{'LLM & Model Integration':20,'Agents & Tools':30,'Product, Data & Infrastructure':50},
 Design:{'Documents (DOCX)':35,PDF:15,'Presentations (PPT)':50},
 Research:{'Regulatory & Compliance':15,Legal:10,'Tax & Finance':25,Strategy:30,'Science & Evidence':20},
 'Data Analysis':{'Consecutive events':40,'Table join':40,'Table reformat':20}
}
const suites:Record<string,string>={'Long Agentic':'long_agentic',Reasoning:'reasoning',Coding:'coding',Browser:'browser','Data Analysis':'data_analysis',Research:'research',Design:'design'}
function requireData(value:unknown,code:string):asserts value {
 if(!value)throw new Error(code)
}
function number(x:unknown,max=100){
 requireData((typeof x==='number'||(typeof x==='string'&&/^\d+(?:\.\d+)?$/.test(x)))&&Number(x)>=0&&Number(x)<=max,'invalid number')
 return Number(x)
}
function csv(raw:string){
 const [header,...lines]=raw.trim().split(/\r?\n/)
 const keys=header.split(',')
 requireData(keys[0]==='model'&&new Set(keys).size===keys.length&&lines.length>0&&lines.length<=1200,'csv header')
 const data=new Map<string,Record<string,string>>()
 for(const line of lines){
  const fields=line.split(',')
  requireData(fields.length===keys.length&&/^[a-zA-Z0-9_.:-]+$/.test(fields[0])&&!data.has(fields[0]),'csv row')
  data.set(fields[0],Object.fromEntries(keys.map((k,i)=>[k,fields[i]])))
 }
 return data
}
export function releaseInfo(js:string){
 const dates=js.match(/\["20\d{6}"(?:,"20\d{6}")*\]/g)?.find(s=>s.includes('"20261216"'))
 const id=dates&&JSON.parse(dates).at(-1) as string|undefined
 requireData(id&&/^20\d{6}$/.test(id)&&js.includes('Cost per successful task'),'version')
 const release=id.slice(0,4)+'-'+id.slice(4,6)+'-'+id.slice(6)
 requireData(new Date(release).toISOString().slice(0,10)===release&&Date.parse(release)<Date.now()+86400000,'release date')
 return {id,release,version:js.match(/"\?v=(\d+)"/)?.[1]||''}
}
export function parseBoard(js:string,table:string,costs:string,categories:string,details:string,old:Board){
 const {release}=releaseInfo(js)
 const scores=csv(table),price=csv(costs),cats=JSON.parse(categories),parts=JSON.parse(details)
 requireData(release>=old.release&&scores.size>=Math.max(10,old.rows.length*.8)&&price.size===scores.size,'incomplete release')
 const {_overall_weights:weights,...groups}=cats
 requireData(Object.keys(groups).length===7&&weights&&Object.keys(weights).every(k=>Object.hasOwn(suites,k)),'scope')
 for(const [suite,key] of Object.entries(suites)){
  requireData(groups[suite]?.length===1&&groups[suite][0]===key&&parts[suite]?.models,'suite')
  if(dimensions[suite])requireData(parts[suite].parts.length===Object.keys(dimensions[suite]).length&&parts[suite].parts.every((p:{name:string})=>Object.hasOwn(dimensions[suite],p.name)),'schema')
 }
 const labels=new Map([...js.matchAll(/"([\w.:-]+)":\{displayName:"([^"]+)"([^{}]*)\}/g)].map(m=>[m[1],m]))
 const rows:BoardRow[]=[]
 for(const [id,row] of scores){
  const cost=price.get(id),meta=labels.get(id)
  requireData(meta&&cost&&Object.keys(row).length===8,'model metadata')
  const level=meta[3].match(/effort:"([a-z0-9_-]{1,20})"/)?.[1]
  requireData(level||meta[3].includes('reasoner:!1'),'effort')
  const effort=(level||'—')+(/with fallback/i.test(meta[3])?'*':'')
  const name=meta[2].replace(/ \((?:xhigh|max|high|medium|low)\)$/,'')
  requireData(/^[A-Za-z0-9][^\r\n\\]{0,119}$/.test(name),'name')
  let total=0,n=0,sum=0,w=0
  for(const [suite,key] of Object.entries(suites)){
   const weight=number(weights[suite]??1),tasks=number(cost['nq_'+key],1e6)
   requireData(weight>0&&Number.isInteger(tasks)&&tasks>0,'task counts')
   total+=number(cost[key],1e7);n+=tasks
   sum+=number(row[key])*weight;w+=weight
  }
  const overall=Number((sum/w).toFixed(2))
  const perSuccess=Number((total/n/overall*100).toFixed(3))
  requireData(number(perSuccess,10000)>0,'cost')
  const values=Object.entries(dimensions).map(([suite,metrics])=>{
   const values=parts[suite].models[id]?.scores
   requireData(values,'missing metrics')
   return Math.round(Object.entries(metrics).reduce((s,[k,v])=>s+number(values[k])*v,0)/10+1e-8)/10
  })
  rows.push({name,effort,cost:perSuccess,scores:[...values,number(row.long_agentic)],releaseDate:old.rows.find(x=>x.name===name)?.releaseDate})
 }
 requireData(new Set(rows.map(r=>r.name+'|'+r.effort)).size===rows.length,'duplicate model')
 return {release,rows}
}
export async function getText(url:string){
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000)})
 if(!response.ok)throw Error('upstream '+response.status)
 return response.text()
}
export async function liveBoard(old:Board,get=getText){
 const home=await get(origin)
 const script=home.match(/src="\.?\/(static\/js\/main\.[a-zA-Z0-9]+\.js)"/)?.[1]
 requireData(script,'script URL')
 const js=await get(origin+script)
 const {id,version}=releaseInfo(js)
 const files=await Promise.all(['table.csv','cost.csv','categories.json','breakdown.json'].map(f=>get(origin+'data/'+id+'/'+f+(version?'?v='+version:''))))
 return parseBoard(js,files[0],files[1],files[2],files[3],old)
}
export function parseKimi(html:string){
 const text=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')
 requireData(text.includes('evaluated Kimi K3.2 Flash (Max)')&&text.includes('Kimi K3.2 Flash (Max) scores'),'AA model')
 const index=number(text.match(/Kimi K3\.2 Flash \(Max\) scores ([\d.]+) on the Artificial Analysis Intelligence Index/)?.[1])
 const taskUSD=number(text.match(/\$([\d.]+) Cost per Intelligence Index task/)?.[1],1e4)
 const benchmarks=text.split('evaluated Kimi K3.2 Flash (Max)')[1].slice(0,850)
 const briefcase=number(benchmarks.match(/AA-Briefcase v1\.1 \((\d+)\)/)?.[1],1e4)
 const code=number(benchmarks.match(/FrontierCode-AA 2\.0 \(([\d.]+)%\)/)?.[1])
 const terminal=number(benchmarks.match(/Terminal-Bench 4\.1 \(([\d.]+)%\)/)?.[1])
 requireData(taskUSD>0&&briefcase>0,'AA cost')
 return {model:'Kimi K3.2 Flash',effort:'max',index,taskUSD,briefcase,code,terminal}
}
