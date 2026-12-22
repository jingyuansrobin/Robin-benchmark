import {useEffect,useState} from 'react'
import {links,type Batch} from './recent-data'
import seed from './recent-seed.json'
import {usd} from './harness-chart'
const label=(s:string)=>s.replace('default fallback','允许默认回退')
export function useReadings(){
 const [data,set]=useState<Batch[]>(seed)
 useEffect(()=>{
 const sync=async()=>{try{
 const r=await fetch('/api/readings',{cache:'no-store'}),v=await r.json()
 if(!r.ok||!Array.isArray(v)||v.length!==2||v.some(x=>!x.rows?.length))throw Error()
 set(v)
 }catch{set(d=>d.map(b=>({...b,failed:true})))}}
 sync();const timer=setInterval(sync,900000);return()=>clearInterval(timer)
 },[])
 return data
}
export default function Recent({data,model}:{data:Batch[],model:string}){
 const [aa,tb]=data
 const ar=aa.rows.filter(r=>r.model===model),tr=tb.rows.filter(r=>r.model===model)
 const priority=(s:string)=>['max','xhigh','high','medium','low'].indexOf(s.split(',')[0])
 const terminal=[...tr.map(x=>({...x,src:1})),...ar.filter(x=>x.terminal!=null).map(x=>({...x,src:0}))].sort((a,b)=>(priority(a.effort)<0?10:priority(a.effort))-(priority(b.effort)<0?10:priority(b.effort)))
 return <div className="newruns">
 <div className="runpanel"><h2>{model}</h2>
 <div className="runintro">Terminal-Bench 4.1　/　通过率</div>
 {terminal.map((r,i)=><div className="runrow" key={i}><div><b>{r.agent}</b> · {label(r.effort)}<small>{r.src?'Terminal-Bench 官方':'Artificial Analysis'}{r.trials?' · '+r.trials+' 次尝试':''}</small></div>
 <div className="runbar"><i style={{width:r.terminal+'%'}}/></div>
 <strong>{r.terminal!.toFixed(2)}%</strong>
 <div className="rprice">{r.src&&r.cost!=null?usd(r.cost)+' / 次':'子项未报价'}</div></div>)}
 {!terminal.length&&<p>该模型暂无可核实的 Terminal-Bench 4.1 子项。</p>}
 <div className="runintro">{new Set(terminal.map(r=>r.agent)).size===1?'目前仅有一种 Harness 的记录。':''}不同机构的运行次数、工具和预算可能不同，结果仅供参考，不计算跨机构排名或帕累托前沿。</div></div>
 {!!ar.length&&<><h2>Artificial Analysis 综合指数</h2><p>下表成本覆盖三项编程评测，按每任务平均美元支出计算。</p>
 <div className="runboard"><div><b>Harness / 档位</b><b>指数</b><b>每任务成本</b></div>
 {ar.map((r,i)=><div key={i}><span>{r.agent} · {label(r.effort)}</span><b>{r.score.toFixed(2)}</b><span>{usd(r.cost)}</span></div>)}</div></>}
 <div className="hnote">数据来源与最近核验时间（北京时间）
 {data.map((b,i)=><p key={i}><a href={links[i]} target="_blank" rel="noreferrer">{i?'Terminal-Bench 4.1':'Artificial Analysis'} ↗</a>　{b.failed?'更新失败，沿用快照 ':''}{new Date(b.checked).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})}</p>)}
 官方单次成本按总费用除以尝试次数。允许默认回退的配置可能调用其他模型。数据来自公开评测，未经 Multica 实测。</div>
 </div>
}
