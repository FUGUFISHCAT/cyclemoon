import type {CycleData} from './model.ts';
import type {Prediction} from './prediction.ts';
import {addDays} from './dates.ts';
export function calendarMarker(data:CycleData,prediction:Prediction|null,date:string){
 const recorded=data.periods.some(p=>p.start<=date&&(p.end?date<=p.end:date===p.start));
 const expected=!recorded&&Boolean(prediction&&!prediction.overdue&&date>=prediction.earliest&&date<=addDays(prediction.latest,prediction.periodDays-1));
 const logged=data.entries.some(e=>e.date===date);
 return {recorded,expected,logged,label:[recorded?'已记录经期':expected?'预计经期':'',logged?'有记录':''].filter(Boolean).join('，')};
}
