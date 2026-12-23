'use client'
import {useState,useEffect} from 'react'
import Recent,{useReadings} from './recent'
import {KimiReference,type KimiData} from './kimi'
import {catalog} from './catalog'
import seed from './harness-seed.json'
import type {Snapshot,Row} from './harness-data'
import {ExternalLink,ArrowUpDown,Search} from 'lucide-react'
import Chart,{short,usd} from './harness-chart'
const sources=['https://artificialanalysis.ai/agents/coding-agents/opencode','https://spreadsheetbench.github.io/leaderboard/?dataset=v2-verified','https://frontierharness.org/']
const aliases:Record<string,string>={
 'DeepSeek-V4.1-Flash-1017':'DeepSeek V4.1 Flash 1017','DeepSeek V4.1 Flash-1017':'DeepSeek V4.1 Flash 1017',
 'Kimi-K3':'Kimi K3','Opus 5.5':'Claude Opus 5.5','HY4':'Hy4','HY4 Flash':'Hy4 Flash','Mistral Large 4.0':'Mistral Large 4'
}
const names=['Artificial Analysis','SpreadsheetBench 2 Verified','FrontierHarness Eval']
function canonical(m:string){
 const key=m.replace(/ \([^()]*\)$/,'')
 return aliases[key]??key
}
export default function Harness({kimi}:{kimi:KimiData}){
 const [data,set]=useState<Snapshot[]>(seed),[brand,setBrand]=useState('DeepSeek'),[requested,pick]=useState('')
 const readings=useReadings()
 useEffect(()=>{if(location.hash==='#recent')pick('DeepSeek V4.1 Flash 1214')},[])
 useEffect(()=>{
 const update=async()=>{try{const r=await fetch('/api/harness',{cache:'no-store'});if(!r.ok)throw Error();const fresh=await r.json();if(!Array.isArray(fresh)||fresh.length!==3||fresh.some(x=>!x.rows?.length))throw Error();set(fresh)}catch{set(d=>d.map(x=>({...x,failed:true})))}}
 update();const t=setInterval(update,900000);return()=>clearInterval(t)
 },[])
 const groups=[2,0,1].flatMap(idx=>[...new Set(data[idx].rows.map(r=>r.model))].map(model=>({idx,model,key:canonical(model)})))
 const {list,brands}=catalog([...groups.map(g=>g.key),kimi.model],readings)
 const current=list.has(brand)?brand:brands[0],options=list.get(current)!
 const choice=options.includes(requested)?requested:options[0]
 const selected=groups.filter(g=>g.key===choice)
 const records=readings.flatMap(b=>b.rows).filter(r=>r.model===choice)
 return <main className="wrap hb simpleh" id="harness">
 <h1>哪个 Harness 表现最好？</h1>
 <label className="hpick">厂商<select value={current} onChange={e=>{setBrand(e.target.value);pick('')}}>
 {brands.map(n=><option key={n}>{n}</option>)}
 </select></label>
 <div className="modelpills">{options.map(n=><button key={n} aria-pressed={choice===n} onClick={()=>pick(n)}>{n}</button>)}</div>
 <div key={choice}>
 {selected.length===0&&(records.length?<Reference data={readings} model={choice}/>:choice===kimi.model?<KimiReference data={kimi} harness/>:null)}
 {selected.map(({idx,model})=><Result key={idx+model} idx={idx} group={data[idx]} model={model}/>)}
 {records.length>0&&<details className="hextra"><summary>查看其他公开记录（仅供参考）</summary><Recent data={readings} model={choice}/></details>}
 <p id="hmethod" className="hnote">每家仅展示已收录的最新 3 款，日期缺失时排在已知日期之后。仅同一评测集、版本和推理档位的对照参与排名。</p>
 </div></main>
}
function Reference({data,model}:{data:ReturnType<typeof useReadings>,model:string}){
 const runs=data.flatMap((b,i)=>b.rows.filter(r=>r.model===model).map(r=>({...r,source:i?'Terminal-Bench 官方':'Artificial Analysis'})))
 const agents=[...new Set(runs.map(r=>r.agent))]
 const available=runs.filter(r=>r.terminal!=null)
 const efforts=['max','xhigh','high','medium','low',...new Set(available.map(r=>r.effort))]
 const effort=efforts.find(e=>agents.every(a=>available.some(r=>r.agent===a&&r.effort===e)))
 const sample=available.filter(r=>!effort||r.effort===effort).sort((a,b)=>b.source.localeCompare(a.source))
 const solo=agents.length===1
 return <div className="hwinner">
 <div className="hhero">
 <div className="hscope">工程开发 · {effort?.replace('default fallback','允许默认回退').toUpperCase()||'不同档位'} · {sample.length?'Terminal-Bench 4.1':'综合指数'}</div>
 <h2>{solo?agents[0]:'不同机构的实测结果'}</h2>
 <p>{solo?'目前只测过这一种 Harness，以下为实测成绩。':'各机构的运行条件不同，分数仅供参考，不排先后。'}</p>
 </div>
 <div className="refs">{(sample.length?sample:runs).map((r,i)=><div key={i}><div><b>{solo?r.source:r.agent}</b><small>{!solo&&r.source+' · '}{!effort&&r.effort+' · '}{r.trials&&r.trials+' 次尝试'}</small></div><strong>{sample.length?r.terminal!.toFixed(2)+'%':r.score.toFixed(2)+' 分'}</strong></div>)}</div>
 </div>
}
function Result({idx,model,group}:{idx:number,model:string,group:Snapshot}){
 const [sort,order]=useState<'score'|'cost'|'time'>('score'),[only,filter]=useState(false)
 const [chosen,choose]=useState(''),[query,search]=useState('')
 const rows=group.rows.filter(x=>x.model===model).sort((a,b)=>b.score-a.score)
 const priced=rows.filter(x=>x.cost!=null).sort((a,b)=>a.cost!-b.cost!)
 const front=priced.length<2?[]:priced.filter(a=>!priced.some(b=>b.cost!<=a.cost!&&b.score>=a.score&&(b.cost!<a.cost!||b.score>a.score)))
 const visible=only&&front.length?front.slice():rows.slice()
 if(sort!=='score')visible.sort((a,b)=>(a[sort]??Infinity)-(b[sort]??Infinity))
 else visible.sort((a,b)=>b.score-a.score)
 const score=(r:Row)=>r.score.toFixed(2)+(idx?'%':'')
 const focus=visible.find(r=>r.name===chosen)??visible.reduce((a,b)=>a.score>=b.score?a:b)
 const list=visible.filter(r=>(short(r)+' '+r.name).toLowerCase().includes(query.trim().toLowerCase()))
 const first=rows[0],next=rows[1],gap=first.score-next.score
 const winners=rows.filter(r=>score(r)===score(first))
 return <div className="hwinner">
 <div className="hhero">
 <div className="hscope">{idx===1?'电子表格':'工程开发'} · {model.split('(').at(-1)?.replace(')','').toUpperCase()} · {rows.length} 种配置</div>
 <div className="row"><h2>{winners.map(short).join(' / ')}</h2><strong>{score(first)}{idx===0?' 分':''}</strong></div>
 <p>{winners.length>1?'并列第一':(idx?'通过率':'指数')+'比第二名 '+short(next)+' 高 '+gap.toFixed(2)+(idx?' 个百分点':' 分')}</p>
 </div>
 <div className="htop">{rows.slice(0,3).map((r,i)=><div key={r.name}><span>{rows.findIndex(x=>score(x)===score(r))+1}</span><b>{short(r)}</b><i><u style={{width:r.score/(first.score||1)*100+'%'}}/></i><strong>{score(r)}</strong></div>)}</div>
 <div className="hsource"><a href={sources[idx]} target="_blank" rel="noreferrer">{names[idx]} ↗</a>{group.failed?' · 暂用快照':''}</div>
 <details className="hextra"><summary>查看全部 {rows.length} 种配置和成本</summary>
 <Chart key={idx+model} {...{rows,priced,front,focus,only,choose}} pct={idx!==0}/>
 <div className="row ht"><h2>Harness 排名 <small>{list.length} / {rows.length}</small></h2>{!!front.length&&<label><input type="checkbox" checked={only} onChange={e=>filter(e.target.checked)}/> 只看帕累托前沿</label>}
 <label className="search"><Search/><input placeholder="搜索 Harness" aria-label="搜索 Harness" value={query} onChange={e=>search(e.target.value)}/></label><select className="hmobile" aria-label="排名排序" value={sort} onChange={e=>order(e.target.value as typeof sort)}><option value="score">成绩优先</option><option value="cost">成本最低</option><option value="time">耗时最短</option></select></div>
 <div className="hlist"><div className="hr hh"><span>Harness</span>{(['score','cost','time'] as const).map((k,i)=><button key={k} className={sort===k?'sorted':''} onClick={()=>order(k)}>{[idx?'通过率':'指数得分','单任务成本','平均耗时'][i]}<ArrowUpDown/></button>)}<span>输出 Token / 任务</span></div>
 {list.map(r=><details className={r===focus?'hrpick':''} key={model+r.name}>
 <summary className="hr" title="展开查看版本、耗时及成绩差距" onClick={()=>choose(r.name)}><div><span className="hn">{visible.indexOf(r)+1} </span><b>{short(r)}</b>{front.includes(r)&&<em>前沿</em>}</div>
 <div className="hm"><i><u style={{width:r.score/(rows[0].score||1)*100+'%'}}/></i>{score(r)}</div>
 <div className="hm cost"><i><u style={{width:(r.cost??0)/(priced.at(-1)?.cost||1)*100+'%'}}/></i>{usd(r.cost)}</div>
 <span>{r.time?r.time.toFixed(1)+' 分钟':'—'}</span><span>{r.tokens?Math.round(r.tokens).toLocaleString('en-US'):'—'}</span></summary>
 <div className="hdetail">{r.name}{r.version&&' · '+r.version}　{r.time!=null&&r.time.toFixed(1)+' 分钟 / 任务'}　{r.tokens!=null&&'输出 '+Math.round(r.tokens).toLocaleString('en-US')+' Token / 任务'}　{r.trials&&r.priced+' / '+r.trials+' 次已计价'}
 <br/>与本组最高分相比，{r.score===rows[0].score?'同为最高分':'低 '+(rows[0].score-r.score).toFixed(2)+(idx?' 个百分点':' 分')}{r.cost!=null&&rows[0].cost!=null&&r.cost!==rows[0].cost&&'，每任务'+(r.cost<rows[0].cost?'节省 ':'多花 ')+usd(Math.abs(rows[0].cost-r.cost))}</div>
 </details>)}
 {!list.length&&<div className="hdetail">没有匹配的配置。<button onClick={()=>{search('');filter(false)}}>清除筛选</button></div>}</div>
 <div className="hnote"><a href={sources[idx]} target="_blank" rel="noreferrer">{idx===2?'FrontierHarness Eval':idx?'SpreadsheetBench 2 Verified':'Artificial Analysis · Coding Agent Index'} <ExternalLink size={13}/></a>　{group.failed?'更新失败，沿用快照':'最近同步'} {new Date(group.checked).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})}（北京时间）
 <p>按同一评测集、模型和推理档位对比。实际 Token、时限和工具配置可能不同。成本为平均每任务美元支出。缺失值显示为 —。数据来自公开评测，未经 Multica 实测。</p>
 <p>前沿表示没有其他配置能在得分不降、成本不升的同时改善至少一项。条形长度按本组各列最大值缩放。{idx===2?'按全部有效尝试计算通过率，审计标记的违规尝试计失败。费用先按每题有报价的尝试取均值，再对题目等权平均。耗时含验证。':idx?'带供应商名称的记录单列。部分成本按完整 247 题总费用折算。':'仅纳入明确记录 Max 档位的完整配置。版本号来自各子测评。'}</p></div>
 </details></div>
}
