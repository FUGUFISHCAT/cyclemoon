import type {CycleData,Period} from './model.ts';
import {isDateKey} from './dates.ts';
// Pending endings confirm only the start; unresolved active periods remain open-ended.
export function periodConflicts(data:CycleData,candidate:Period):Period[]{
 if(!isDateKey(candidate.start)||(candidate.end&&(!isDateKey(candidate.end)||candidate.end<candidate.start)))return [];
 const until=(p:Period)=>p.end??(p.endPending?p.start:'9999-12-31');
 return data.periods.filter(p=>p.id!==candidate.id&&p.start<=until(candidate)&&candidate.start<=until(p)).sort((a,b)=>a.start.localeCompare(b.start));
}
