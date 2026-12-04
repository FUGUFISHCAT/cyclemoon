import type {CycleData,Entry,Period} from './model.ts';
import {validateData} from './backup.ts';
import {isDateKey} from './dates.ts';
export function saveDailyEntry(data:CycleData,entry:Entry,today:string):CycleData {
 if(!isDateKey(entry.date)||entry.date>today)throw Error('请核对记录日期');
 return validateData({...data,entries:[...data.entries.filter(e=>e.date!==entry.date),entry]});
}
export function savePeriodDates(data:CycleData,period:Period,today:string,editing:boolean):CycleData {
 if(!isDateKey(period.start)||period.start>today||(period.end&&(!isDateKey(period.end)||period.end>today)))throw Error('请核对经期日期');
 if(editing&&!data.periods.some(p=>p.id===period.id))throw Error('这条经期已变化，请重新打开');
 if(!editing&&data.periods.some(p=>p.id===period.id))throw Error('记录编号重复，请重新打开');
 return validateData({...data,periods:[...data.periods.filter(p=>p.id!==period.id),period]});
}
