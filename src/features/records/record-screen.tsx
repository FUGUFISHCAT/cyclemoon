import {useState} from 'react';
import {View,Pressable} from 'react-native';
import {Sheet} from '@/components/sheet';
import {AppText,Button,Card,Screen} from '@/components/ui';
import {Field} from '@/components/form';
import {DataStatus} from '@/components/data-status';
import {useDataStore} from '@/store/use-data-store';
import {useDraftSave} from '@/store/use-draft-save';
import {entryForDate} from '@/domain/record-draft';
import {saveDailyEntry,savePeriodDates} from '@/domain/record-actions';
import {createPeriodId} from '@/domain/record-id';
import {localToday} from '@/domain/dates';
import type {Entry} from '@/domain/model';
import {useTheme} from '@/theme/tokens';

function Chips({label,value,options,onChange,optional=false}:{label:string;value:string;options:{value:string;label:string}[];onChange:(v:string)=>void;optional?:boolean}){
 const {colors}=useTheme();
 return <View style={{gap:8}}><AppText kind='caption'>{label}</AppText><View style={{flexDirection:'row',gap:6,flexWrap:optional?'wrap':'nowrap'}}>{options.map(o=><Pressable key={o.value} accessibilityRole='button' accessibilityLabel={label+'：'+o.label} accessibilityState={{selected:value===o.value}} onPress={()=>onChange(optional&&value===o.value?'':o.value)} style={{...(optional?{minWidth:64}:{flex:1}),minHeight:44,borderRadius:12,paddingHorizontal:8,alignItems:'center',justifyContent:'center',backgroundColor:value===o.value?colors.tint:colors.background,borderWidth:1,borderColor:value===o.value?colors.primary:colors.border}}><AppText>{o.label}</AppText></Pressable>)}</View></View>;
}
export default function RecordScreen(){const [open,setOpen]=useState(false);return <Screen title='每日记录' subtitle='历史记录在日历中查看'><Button title='记录今天' onPress={()=>setOpen(true)}/><RecordPanel date={localToday()} visible={open} onClose={()=>setOpen(false)}/></Screen>;}

type PanelProps={date:string;visible:boolean;onClose:()=>void};
export function RecordPanel({date,visible,onClose}:PanelProps){
 const ready=useDataStore(s=>s.ready);
 return visible&&ready?<DailyForm date={date} onClose={onClose}/>:null;
}
function DailyForm({date,onClose}:{date:string;onClose:()=>void}){
 const {snapshot:{data},busy}=useDataStore();const save=useDraftSave();
 // Capture the selected date and snapshot once. Background refreshes cannot overwrite an open draft.
 const [draft,setDraft]=useState(()=>entryForDate(data,date));const [baseline,setBaseline]=useState(draft);
 const [closing,setClosing]=useState(false),[message,setMessage]=useState('');
 const dirty=JSON.stringify(draft)!==JSON.stringify(baseline);
 const patch=(v:Partial<Entry>)=>setDraft(d=>({...d,...v}));
 async function submit(){setMessage('');try{if(await save(saveDailyEntry(data,draft,localToday()))){setBaseline(draft);setMessage('已保存');}}catch(e){setMessage(e instanceof Error?e.message:'保存失败，请重试');}}
 return <Sheet visible title={draft.date===localToday()?'记录今天':'每日记录 · '+draft.date} onClose={()=>dirty?setClosing(true):onClose()}>
 <DraftStatus closing={closing} onContinue={()=>setClosing(false)} onDiscard={onClose} message={message}/>
 <Chips label='经量' value={draft.flow} options={['none','light','medium','heavy'].map((value,i)=>({value,label:['无','少量','中等','较多'][i]}))} onChange={flow=>patch({flow:flow as Entry['flow']})}/>
 <Chips label='痛感' value={String(draft.pain)} options={['无','轻微','中等','严重'].map((label,i)=>({label,value:String(i)}))} onChange={v=>patch({pain:Number(v)})}/>
 <Chips label='心情（可选）' optional value={draft.mood} options={['平静','开心','低落','烦躁','焦虑'].map(value=>({value,label:value}))} onChange={mood=>patch({mood})}/>
 {draft.mood&&!['平静','开心','低落','烦躁','焦虑'].includes(draft.mood)&&<AppText kind='caption'>已记录心情：{draft.mood}</AppText>}
 <Field label='备注' value={draft.note} onChange={note=>patch({note})} multiline/>
 <Button title='保存记录' disabled={busy} onPress={()=>void submit()}/>
 </Sheet>;
}
export function PeriodPanel({date,visible,onClose,periodId}:{periodId?:string}&PanelProps){
 const ready=useDataStore(s=>s.ready);return visible&&ready?<PeriodForm date={date} onClose={onClose} periodId={periodId}/>:null;
}
function PeriodForm({date,periodId,onClose}:{date:string;periodId?:string;onClose:()=>void}){
 const {snapshot:{data},busy}=useDataStore();const save=useDraftSave();
 const [draft,setDraft]=useState(()=>{const p=data.periods.find(p=>p.id===periodId);return {id:periodId??createPeriodId(),start:p?.start??date,end:p?.end??'',pending:p?.endPending===true};});
 const [editing,setEditing]=useState(Boolean(periodId)),[baseline,setBaseline]=useState(draft),[closing,setClosing]=useState(false),[message,setMessage]=useState('');
 const dirty=JSON.stringify(draft)!==JSON.stringify(baseline);
 async function submit(){setMessage('');try{
  const period={id:draft.id,start:draft.start,end:draft.end||null,...(!draft.end&&draft.pending?{endPending:true as const}:{})};
  if(await save(savePeriodDates(data,period,localToday(),editing))){setEditing(true);setBaseline(draft);setMessage('已保存');}
 }catch(e){setMessage(e instanceof Error?e.message:'保存失败，请重试');}}
 return <Sheet visible title={editing?'编辑经期始末':'新增经期始末'} onClose={()=>dirty?setClosing(true):onClose()}>
 <DraftStatus closing={closing} onContinue={()=>setClosing(false)} onDiscard={onClose} message={message}/>
 <Field dateInput label='开始日期' value={draft.start} onChange={start=>setDraft(d=>({...d,start}))}/>
 <Field dateInput label='结束日期（可留空）' value={draft.end} onChange={end=>setDraft(d=>({...d,end,pending:end?false:d.pending}))}/>
 <Button title='保存经期' disabled={busy} onPress={()=>void submit()}/>
 </Sheet>;
}
function DraftStatus({closing,onContinue,onDiscard,message}:{closing:boolean;onContinue:()=>void;onDiscard:()=>void;message:string}){
 const conflict=useDataStore(s=>s.error?.includes('其他窗口已修改数据'));
 return <><DataStatus/>{message&&<AppText kind='caption'>{message}</AppText>}{conflict&&<AppText>当前输入已保留。请先复制草稿，点击上方“重新读取本地数据”，再关闭并重新打开进行编辑。</AppText>}{closing&&<View style={{gap:8}}><AppText>有内容尚未保存。</AppText><Button title='继续编辑' onPress={onContinue}/><Button secondary title='放弃草稿并关闭' onPress={onDiscard}/></View>}</>;
}
export function HistoryRecords({date}:{date:string}){
 const {snapshot:{data,revision},busy,save}=useDataStore();const [target,setTarget]=useState<{date:string;id?:string;period?:boolean}|null>(null);const [remove,setRemove]=useState<{id:string;body:boolean}|null>(null);
 const [message,setMessage]=useState('');
 async function confirmDelete(){if(!remove)return;const next=remove.body?{...data,entries:data.entries.filter(e=>e.date!==remove.id)}:{...data,periods:data.periods.filter(p=>p.id!==remove.id)};if(await save(next,revision)){setRemove(null);setMessage('已删除');}}
 return <View style={{gap:16}}><AppText kind='heading'>历史记录</AppText>{message&&<AppText>{message}</AppText>}<DataStatus/>
 {remove&&<Card><AppText>确认删除此记录？建议先备份。</AppText><Button title='取消删除' onPress={()=>setRemove(null)}/><Button secondary title='确认删除' disabled={busy} onPress={()=>void confirmDelete()}/></Card>}
 <Button secondary title={'记录 '+date} onPress={()=>setTarget({date})}/>
 <AppText kind='heading'>经期始末</AppText>{!data.periods.length&&<AppText>暂无经期记录</AppText>}
 {[...data.periods].sort((a,b)=>b.start.localeCompare(a.start)).map(p=><Card key={p.id}><AppText>{p.start} → {p.end??(p.endPending?'结束待确认':'进行中')}</AppText><Button secondary title={'编辑经期 '+p.start} onPress={()=>setTarget({date:p.start,id:p.id,period:true})}/><Button secondary title={'删除经期 '+p.start} onPress={()=>setRemove({id:p.id,body:false})}/></Card>)}
 <AppText kind='heading'>每日记录</AppText>{!data.entries.length&&<AppText>暂无每日记录</AppText>}
 {[...data.entries].sort((a,b)=>b.date.localeCompare(a.date)).map(e=><Card key={e.date}><AppText>{e.date} · {e.mood||'未填写心情'}</AppText><AppText>{e.note||'无备注'}</AppText><Button secondary title={'编辑每日记录 '+e.date} onPress={()=>setTarget({date:e.date})}/><Button secondary title={'删除每日记录 '+e.date} onPress={()=>setRemove({id:e.date,body:true})}/></Card>)}
 {target&&(target.period?<PeriodPanel date={target.date} periodId={target.id} visible onClose={()=>setTarget(null)}/>:<RecordPanel date={target.date} visible onClose={()=>setTarget(null)}/>)}
 </View>;
}
