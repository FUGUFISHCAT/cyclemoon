import type {CycleData} from './model.ts';
import {predict} from './prediction.ts';
import {daysBetween,addDays} from './dates.ts';
export type HealthPhase='menstrual'|'follicular'|'ovulatory'|'luteal'|'premenstrual'|'uncertain';
export function cycleOverview(data:CycleData,today:string){
 const p=predict(data,today); const last=[...data.periods].filter(x=>x.start<=today).sort((a,b)=>b.start.localeCompare(a.start))[0];
 if(!p)return {prediction:null,phase:'uncertain' as HealthPhase,label:'阶段不确定',detail:'添加经期记录，并在“我的”设置周期参数',remaining:null};
 const remaining=daysBetween(today,p.next);
 if(p.overdue)return {prediction:p,phase:'uncertain' as HealthPhase,label:'阶段不确定',detail:'预计经期已过，请核对记录',remaining};
 const recorded=last&&(last.end?today<=last.end:today===last.start);
 if(recorded)return {prediction:p,phase:'menstrual' as HealthPhase,label:'月经期 · 已记录',detail:'月经期属于卵泡期的一部分；记录不代表已测量排卵',remaining};
 const reliable=data.periods.length>=4&&!data.profile?.irregular&&daysBetween(p.earliest,p.latest)<=6&&last?.end&&!last.endPending;
 if(!reliable)return {prediction:p,phase:(remaining<=7?'premenstrual':'uncertain') as HealthPhase,label:'阶段不确定 · 估计',detail:'历史不足、未确认结束或波动较大，不推算精确阶段天数',remaining};
 const phase:HealthPhase=today<p.ovulationFrom?'follicular':today>p.ovulationTo?'luteal':'ovulatory';
 return {prediction:p,phase,label:({follicular:'卵泡期',luteal:'黄体期',ovulatory:'排卵附近'} as const)[phase]+' · 估计',detail:phase==='follicular'?'估计从 '+last.start+' 至排卵附近（'+p.ovulationFrom+'—'+p.ovulationTo+'）':phase==='luteal'?'估计在排卵附近（'+p.ovulationFrom+'—'+p.ovulationTo+'）之后，至 '+addDays(p.next,-1)+' 左右':'经验窗口 '+p.ovulationFrom+'—'+p.ovulationTo+'；未测量排卵',remaining};
}
