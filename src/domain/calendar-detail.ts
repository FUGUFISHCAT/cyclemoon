import type {CycleData} from './model.ts';
import {cycleOverview} from './cycle-overview.ts';
export function calendarDetail(data:CycleData,date:string){
 const entry=data.entries.find(e=>e.date===date)??null;
 const recorded=data.periods.some(p=>p.start<=date&&(p.end?date<=p.end:date===p.start));
 if(recorded)return {entry,phase:'menstrual' as const,label:'月经期 · 已记录'};
 const past={...data,periods:data.periods.filter(p=>p.start<=date)};
 const o=cycleOverview(past,date);
 if(o.phase==='follicular'||o.phase==='ovulatory'||o.phase==='luteal')return {entry,phase:o.phase,label:o.label};
 return {entry,phase:'uncertain' as const,label:'阶段未确定'};
}
