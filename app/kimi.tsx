import {seed} from './seed'
import {aaUrl} from './livebench'

export type KimiData=typeof seed.kimi & {failed?:boolean}
export function KimiReference({data,harness=false}:{data:KimiData,harness?:boolean}){
 return <section className="kimiref" id={harness?'kimi-harness':'kimi'}>
 <div className="khead"><strong>{data.model} <small>{data.effort}</small></strong>
 <a href={aaUrl} target="_blank" rel="noreferrer">Artificial Analysis ↗</a></div>
 <div className="kstats">{[
 ['智能指数',data.index],['AA-Briefcase 1.1',data.briefcase+' Elo'],['FrontierCode-AA 2.0',data.code+'%'],['Terminal-Bench 4.1',data.terminal+'%'],['智能指数每任务成本','$'+data.taskUSD.toFixed(2)]
 ].map(([name,v])=><div key={name}><span>{name}</span><b>{v}</b></div>)}</div>
 <div className="kfoot">{harness?'暂无同条件多 Harness 对照，这些指标仅供参考。':'LiveBench 暂未收录，AA 成绩不参与四维排名和前沿计算。'}成本按 AA 每次任务计。{data.failed?' 更新失败，显示上次快照。':''}{data.checked?' 核验于 '+new Date(data.checked).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'}):' · 内置快照'}</div>
 </section>
}
