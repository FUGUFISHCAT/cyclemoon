import type {CycleData,Entry,Period} from './model.ts';
import {entryForDate} from './record-draft.ts';
import {validateData} from './backup.ts';
import {isDateKey} from './dates.ts';
export function recordPeriod(data:CycleData,date:string,id?:string){return id?data.periods.find(p=>p.id===id):data.periods.find(p=>p.start<=date&&((p.end&&p.end>=date)||(!p.end&&!p.endPending)));}
export function saveDailyPeriod(data:CycleData,date:string,flow:Entry['flow'],period:Period,today:string,history=false){
 if(!isDateKey(date)||date>today||(!history&&period.start>date)||period.start>today||(period.end&&period.end>today))throw Error('请核对记录日期与经期日期');
 const entry={...entryForDate(data,date),flow};
 return validateData({...data,periods:[...data.periods.filter(p=>p.id!==period.id),period],entries:[...data.entries.filter(e=>e.date!==date),entry]});
}
