import {useState,useRef,useEffect} from 'react'
import {TrendingUp} from 'lucide-react'
import type {Row} from './harness-data'

export const short=(r:Row)=>r.name.replace('DeepSeek Harness: ','DSH · ')
export const usd=(n:number|null)=>n==null?'—':'$'+n.toFixed(3)
export default function Chart({rows,priced,front,focus,choose,pct,only}:{
 rows:Row[],priced:Row[],front:Row[],focus:Row,choose:(s:string)=>void,pct:boolean,only:boolean
}){
 const ref=useRef<HTMLDivElement>(null)
 const [width,W]=useState(630),[hover,H]=useState('')
 useEffect(()=>{const obs=new ResizeObserver(e=>W(e[0].contentRect.width));obs.observe(ref.current!);return()=>obs.disconnect()},[])
 const score=(r:Row)=>r.score.toFixed(2)+(pct?'%':'')
 const metric=pct?'通过率':'指数得分'
 const active=rows.find(r=>r.name===hover)??focus
 const small=width<540, left=small?37:44,right=width-15,bottom=small?205:255,top=20
 const low=Math.max(0,Math.floor(Math.min(...priced.map(r=>r.score))-1)),high=Math.min(100,Math.ceil(Math.max(...priced.map(r=>r.score))+1))
 const minCost=priced[0]?.cost||1,maxCost=priced.at(-1)?.cost||1
 const span=Math.max(.15,Math.log(maxCost/minCost)),lo=Math.log(minCost)-span*.08,hi=Math.log(minCost)+span*1.08
 const x=(r:Row)=>left+(Math.log(r.cost!)-lo)/(hi-lo)*(right-left)
 const y=(r:Row)=>top+(high-r.score)/(high-low)*(bottom-top)
 const points=only?front:priced
 const labels:number[][]=[]
 function label(r:Row){
  const name=small?short(r).replace('OpenCode 1.19.4','OpenCode v1').replace('mini-SWE-agent','mini-SWE'):short(r),w=name.length*(small?6.4:7.2)+9
  for(const [l,t] of [[x(r)-w/2,y(r)-27],[x(r)+11,y(r)-10],[x(r)-w-9,y(r)-10],[x(r)-w/2,y(r)+10],[x(r)+6,y(r)-26],[x(r)+8,y(r)+8],[x(r)-w-5,y(r)+8],[x(r)-w-7,y(r)-24]]){
   if(l<left-3||l+w>width||t<0||t+17>bottom||labels.some(([a,b,c])=>a<l+w&&l<a+c&&Math.abs(b-t)<19)||points.some(p=>x(p)>l-6&&x(p)<l+w+6&&y(p)>t-7&&y(p)<t+24))continue
   labels.push([l,t,w])
   return <text key={r.name} x={l+3} y={t+13} fill="white" fontWeight="500" pointerEvents="none">{name}</text>
  }
 }
 const line=front.map(r=>x(r)+','+y(r)).join(' ')
 return <div className="panel hchart">
 <section><div className="row"><h2>成本与{metric}</h2>{front.length>0&&<div className="legend"><span/>其他<b/>帕累托前沿</div>}</div>
 <div className="plot" ref={ref} onMouseLeave={()=>H('')}>
 {front.length>0?<><svg width="100%" height={bottom+29} aria-label="单任务成本与成绩散点图">
 <defs><linearGradient id="hshade" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#ff8557" stopOpacity=".21"/><stop offset="1" stopColor="#ff8557" stopOpacity="0"/></linearGradient></defs>
 {[0,1,2,3,4].map(i=>{const a=top+(bottom-top)*i/4;return <g key={i}><path stroke="#404755" strokeDasharray="3 4" d={'M'+left+' '+a+'H'+right}/><text x={left-7} textAnchor="end" y={a+4}>{+((high-(high-low)*i/4).toFixed(1))}{pct?'%':''}</text></g>})}
 {Array.from({length:small?4:6},(_,i)=>{const k=i/(small?3:5),a=left+(right-left)*k;return <g key={i}><path stroke="#37404c" strokeDasharray="3 5" d={'M'+a+' '+top+'V'+bottom}/><text x={a} textAnchor={k===1?'end':'middle'} y={bottom+20}>${Math.exp(lo+(hi-lo)*k).toFixed(minCost<.05||span<.4?3:2)}</text></g>})}
 <polygon fill="url(#hshade)" points={x(front[0])+','+bottom+' '+line+' '+x(front.at(-1)!)+','+bottom}/>
 <polyline fill="none" stroke="#ff8758" strokeWidth="2" points={line}/>
 {[...points.filter(r=>!front.includes(r)),...front].map(r=><g key={r.name} role="button" tabIndex={0} aria-label={short(r)+' '+score(r)+' '+usd(r.cost)} style={{cursor:'pointer'}} onMouseEnter={()=>H(r.name)} onFocus={()=>H(r.name)} onBlur={()=>H('')} onClick={()=>{choose(r.name);H('')}} onKeyDown={e=>{if(e.key==='Enter')choose(r.name)}}>
 <circle cx={x(r)} cy={y(r)} r={9} fill={front.includes(r)?'#ff88552e':'transparent'}/>
 <circle cx={x(r)} cy={y(r)} r={front.includes(r)?5.7:4.8} fill={front.includes(r)?'#ff895c':'#99adc8'} stroke="#171d29"/></g>)}
 {points.includes(active)&&<circle cx={x(active)} cy={y(active)} r={9} stroke="white" strokeWidth="1.6" fill="none" pointerEvents="none"/>}
 {[...new Set([active,...front.slice().reverse(),...points.filter(r=>/Codex CLI|Claude Code|DSH|Harness: Code/.test(r.name))])].filter(r=>points.includes(r)).map(label)}
 </svg><div className="axis">每任务成本（美元 · 对数刻度）{priced.length<rows.length&&' · 仅显示已报价配置'}</div></>:<div className="hmissing">公开报价不足两条，暂不计算成本前沿。<br/>可在下方比较{metric}。</div>}
 </div>
 <div className="hfocus"><select aria-label="在图中定位 Harness" value={focus.name} onChange={e=>{choose(e.target.value);H('')}}>{(only&&front.length?front:rows).map(r=><option key={r.name} value={r.name}>{short(r)}</option>)}</select>
 <div><strong>{score(focus)}</strong> · {usd(focus.cost)}{focus.time!=null?' · '+focus.time.toFixed(1)+' 分钟':''}</div></div>
 {hover&&active!==focus&&<div className="hpeek">{short(active)}　{score(active)}　{usd(active.cost)}</div>}
 </section>
 <aside><h2><TrendingUp/>{front.length?'前沿配置':'成绩排名'} <em>{front.length||rows.length}</em></h2>
 <div className="hbest">{(front.length?front:rows).map((r,i)=><button key={r.name} className={focus===r?'picked':''} onClick={()=>choose(r.name)} onMouseEnter={()=>H(r.name)} onMouseLeave={()=>H('')}>
 <span>{short(r)}<small>{front.length?(i===0?'成本最低':i===front.length-1?'前沿最高分':'前沿配置')+' · ':''}{usd(r.cost)}</small></span><strong>{score(r)}</strong></button>)}</div>
 </aside></div>
}
