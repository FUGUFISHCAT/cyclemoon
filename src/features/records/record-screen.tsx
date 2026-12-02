import {useState} from 'react';
import {View,Pressable} from 'react-native';
import {Sheet} from '@/components/sheet';
import {AppText,Button,Card,Screen,Notice} from '@/components/ui';
import {Field,Choices,Toggle} from '@/components/form';
import {DataStatus} from '@/components/data-status';
import {useDataStore} from '@/store/use-data-store';
import {useDraftSave} from '@/store/use-draft-save';
import {entryForDate} from '@/domain/record-draft';
import {recordPeriod,saveDailyPeriod} from '@/domain/quick-record';
import {createPeriodId} from '@/domain/record-id';
import {localToday,isDateKey} from '@/domain/dates';
import type {CycleData,Entry} from '@/domain/model';
import {useTheme} from '@/theme/tokens';
const flows=['none','light','medium','heavy'] as const;
const flowOptions=flows.map((value,i)=>({value,label:['无','少量','中等','较多'][i]}));
function initialDraft(data:CycleData,date:string,id?:string){const p=recordPeriod(data,date,id);return {entry:entryForDate(data,date),start:p?.start??date,end:p?.end??'',id:p?.id,pending:p?.endPending===true};}
export default function RecordScreen(){const [open,setOpen]=useState(false);return <Screen title='记录' subtitle='历史记录请前往日历'><Button title='记录今天' onPress={()=>setOpen(true)}/><RecordPanel date={localToday()} visible={open} onClose={()=>setOpen(false)}/></Screen>;}
export function RecordPanel({date,visible,onClose,periodId,history=false,body=false}:{date:string;visible:boolean;onClose:()=>void;periodId?:string;history?:boolean;body?:boolean}){
 const [generation,reset]=useState(0);
 const ready=useDataStore(s=>s.ready);
 return visible&&ready?<RecordForm key={generation} onReload={()=>void useDataStore.getState().load().then(()=>{if(!useDataStore.getState().error)reset(g=>g+1);})} initialDate={date} onClose={onClose} periodId={periodId} history={history} body={body}/>:null;
}
function RecordForm({initialDate,onClose,periodId,history,body,onReload}:{onReload:()=>void;initialDate:string;onClose:()=>void;periodId?:string;history:boolean;body:boolean}){
 const {snapshot:{data},busy,error}=useDataStore();const save=useDraftSave();const {colors}=useTheme();
 const [draft,setDraft]=useState(()=>initialDraft(data,initialDate,periodId));const [baseline,setBaseline]=useState(draft);
 const [tab,setTab]=useState<'period'|'body'>(body?'body':'period');const [closing,setClosing]=useState(false);const [pendingDate,setPendingDate]=useState<string|null>(null);const [message,setMessage]=useState('');
 const dirty=JSON.stringify(draft)!==JSON.stringify(baseline);
 const patchEntry=(v:Partial<Entry>)=>setDraft(d=>({...d,entry:{...d.entry,...v}}));
 const load=(date:string)=>{const next=initialDraft(data,date,periodId);setDraft(next);setBaseline(next);setPendingDate(null);setMessage('');};
 const changeDate=(date:string)=>{if(!isDateKey(date)||date===draft.entry.date)return;if(dirty)setPendingDate(date);else load(date);};
 async function submit(){setMessage('');try{
  if(tab==='body'){
   if(draft.entry.date>localToday())throw Error('不能记录未来日期');
   if(await save({...data,entries:[...data.entries.filter(e=>e.date!==draft.entry.date),draft.entry]})){setBaseline(b=>({...b,entry:draft.entry}));setMessage('已保存');}
  }else{
   const id=draft.id??createPeriodId();
   const p={id,start:draft.start,end:draft.end||null,...(!draft.end&&draft.pending?{endPending:true as const}:{})};
   if(await save(saveDailyPeriod(data,draft.entry.date,draft.entry.flow,p,localToday(),history))){
    setDraft(d=>({...d,id}));setBaseline(b=>({...b,id,start:draft.start,end:draft.end,pending:draft.pending,entry:{...b.entry,flow:draft.entry.flow}}));setMessage('已保存');
   }
  }
 }catch(e){setMessage(e instanceof Error?e.message:'保存失败，请重试');}}
 return <Sheet visible onClose={()=>dirty?setClosing(true):onClose()} title={'记录 · '+draft.entry.date}>
 {closing&&<Notice><AppText>有内容尚未保存。</AppText><Button title='继续编辑' onPress={()=>setClosing(false)}/><Button secondary title='放弃草稿并关闭' onPress={onClose}/></Notice>}
 <DataStatus/>{message&&<Notice>{message}</Notice>}
 {error?.includes('其他窗口已修改数据')&&<Button secondary title='放弃草稿并载入最新记录' onPress={onReload}/>}

 <View style={{flexDirection:'row',gap:8}}>{(['period','body'] as const).map(t=><Pressable key={t} accessibilityRole='tab' accessibilityState={{selected:tab===t}} accessibilityLabel={t==='period'?'经期':'身体与心情'} onPress={()=>setTab(t)} style={{flex:1,minHeight:48,borderRadius:12,backgroundColor:tab===t?colors.tint:colors.background,justifyContent:'center',alignItems:'center'}}><AppText>{t==='period'?'经期':'身体与心情'}</AppText></Pressable>)}</View>
 {tab==='period'?<>
 {(history||!draft.id)&&<Field dateInput label='开始日期' value={draft.start} onChange={start=>setDraft(d=>({...d,start}))}/>}
 {(history||draft.id)&&<Field dateInput label='结束日期（未结束可留空）' value={draft.end} onChange={end=>setDraft(d=>({...d,end,pending:end?false:d.pending}))}/>}
 <Choices label='今天的量' value={draft.entry.flow} options={flowOptions} onChange={flow=>patchEntry({flow:flow as Entry['flow']})}/>
 </>:<>
 <Field dateInput label='记录日期' value={draft.entry.date} onChange={changeDate}/>
 {pendingDate&&<Notice><AppText>切换日期会放弃未保存内容。</AppText><Button title='保留当前草稿' onPress={()=>setPendingDate(null)}/><Button secondary title='放弃草稿并切换日期' onPress={()=>load(pendingDate)}/></Notice>}
 <Choices label='心情' value={draft.entry.mood} options={['平静','开心','低落','烦躁','焦虑','疲惫'].map(value=>({value,label:value}))} onChange={mood=>patchEntry({mood})}/>
 <Field label='心情补充' value={draft.entry.mood} onChange={mood=>patchEntry({mood})}/>
 <Toggle label='点滴出血' value={draft.entry.spotting} onChange={spotting=>patchEntry({spotting})}/>
 {(['pain','fatigue'] as const).map(key=><Choices key={key} label={key==='pain'?'疼痛':'疲劳'} value={String(draft.entry[key])} options={['无','轻','中','重'].map((label,i)=>({label,value:String(i)}))} onChange={v=>patchEntry({[key]:Number(v)})}/>)}
 <Field label='备注' value={draft.entry.note} onChange={note=>patchEntry({note})} multiline/>
 </>}
 <Button title='保存记录' disabled={busy} onPress={()=>void submit()}/>
 </Sheet>;
}
export function HistoryRecords({date}:{date:string}){
 const {snapshot:{data,revision},busy,save}=useDataStore();const [target,setTarget]=useState<{date:string;id?:string;body?:boolean}|null>(null);const [remove,setRemove]=useState<{id:string;body:boolean}|null>(null);
 const [message,setMessage]=useState('');
 async function confirmDelete(){if(!remove)return;const next=remove.body?{...data,entries:data.entries.filter(e=>e.date!==remove.id)}:{...data,periods:data.periods.filter(p=>p.id!==remove.id)};if(await save(next,revision)){setRemove(null);setMessage('已删除');}}
 return <View style={{gap:16}}><AppText kind='heading'>历史记录</AppText>{message&&<Notice>{message}</Notice>}
 {remove&&<Card><AppText>确认删除此记录？建议先备份。</AppText><Button title='取消删除' onPress={()=>setRemove(null)}/><Button secondary title='确认删除' disabled={busy} onPress={()=>void confirmDelete()}/></Card>}
 <Button title={'记录 '+date} onPress={()=>setTarget({date})}/>
 <AppText kind='heading'>已保存的经期</AppText>{!data.periods.length&&<AppText>暂无经期记录</AppText>}
 {[...data.periods].sort((a,b)=>b.start.localeCompare(a.start)).map(p=><Card key={p.id}><AppText>{p.start} → {p.end??(p.endPending?'结束待确认':'进行中')}</AppText><Button secondary title={'编辑经期 '+p.start} onPress={()=>setTarget({date:p.start,id:p.id})}/><Button secondary title={'删除经期 '+p.start} onPress={()=>setRemove({id:p.id,body:false})}/></Card>)}
 <AppText kind='heading'>身体与心情记录</AppText>{!data.entries.length&&<AppText>暂无身体记录</AppText>}
 {[...data.entries].sort((a,b)=>b.date.localeCompare(a.date)).map(e=><Card key={e.date}><AppText>{e.date} · {e.mood||'未填写心情'}</AppText><AppText>{e.note||'无备注'}</AppText><Button secondary title={'编辑身体记录 '+e.date} onPress={()=>setTarget({date:e.date,body:true})}/><Button secondary title={'删除身体记录 '+e.date} onPress={()=>setRemove({id:e.date,body:true})}/></Card>)}
 {target&&<RecordPanel date={target.date} periodId={target.id} body={target.body} history visible onClose={()=>setTarget(null)}/>}
 </View>;
}
