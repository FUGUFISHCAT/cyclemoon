import {useState} from 'react';
import {View,Pressable} from 'react-native';
import {Sheet} from '@/components/sheet';
import {AppText,Button,Screen} from '@/components/ui';
import {Field} from '@/components/form';
import {DataStatus} from '@/components/data-status';
import {useDataStore} from '@/store/use-data-store';
import {useDraftSave} from '@/store/use-draft-save';
import {entryForDate} from '@/domain/record-draft';
import {saveDailyEntry,savePeriodDates} from '@/domain/record-actions';
import {createPeriodId} from '@/domain/record-id';
import {localToday} from '@/domain/dates';
import {periodConflicts} from '@/domain/period-conflicts';
import type {Entry,Period} from '@/domain/model';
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
type PeriodDraft={id:string;start:string;end:string;pending:boolean};
type PeriodFrame={draft:PeriodDraft;baseline:PeriodDraft;editing:boolean};
function PeriodForm({date,periodId,onClose}:{date:string;periodId?:string;onClose:()=>void}){
 const {snapshot:{data,revision:currentRevision},busy,save}=useDataStore();
 const [revision,setRevision]=useState(currentRevision);
 const [frames,setFrames]=useState<PeriodFrame[]>(()=>{const p=data.periods.find(p=>p.id===periodId);const draft={id:periodId??createPeriodId(),start:p?.start??date,end:p?.end??'',pending:p?.endPending===true};return [{draft,baseline:draft,editing:Boolean(periodId)}];});
 const [closing,setClosing]=useState(false),[message,setMessage]=useState(''),[showOverlap,setShowOverlap]=useState(false);
 const frame=frames[frames.length-1],{draft,baseline,editing}=frame;
 const dirty=JSON.stringify(draft)!==JSON.stringify(baseline);
 const candidate:Period={id:draft.id,start:draft.start,end:draft.end||null,...(!draft.end&&draft.pending?{endPending:true as const}:{})};
 const overlaps=periodConflicts(data,candidate);
 function patch(v:Partial<PeriodDraft>){setFrames(all=>all.map((f,i)=>i===all.length-1?{...f,draft:{...f.draft,...v}}:f));setShowOverlap(false);setMessage('');}
 function back(){setClosing(false);setShowOverlap(false);setMessage('');if(frames.length>1){setFrames(all=>all.slice(0,-1));setShowOverlap(true);}else onClose();}
 function editPrevious(p:Period){const d={id:p.id,start:p.start,end:p.end??'',pending:p.endPending===true};setFrames(all=>[...all,{draft:d,baseline:d,editing:true}]);setShowOverlap(false);setMessage('当前草稿已保留，保存历史修改后返回。');}
 async function submit(){setMessage('');if(overlaps.length){setShowOverlap(true);return;}try{
  if(await save(savePeriodDates(data,candidate,localToday(),editing),revision)){
   // Only this editor session's own successful write advances its expected revision.
   // External writes still fail the repository's compare-and-swap check.
   setRevision(revision+1);
   setFrames(all=>all.map((f,i)=>i===all.length-1?{...f,baseline:draft,editing:true}:f));setMessage('已保存');
  }
 }catch(e){setMessage(e instanceof Error?e.message:'保存失败，请重试');}}
 return <Sheet visible title={frames.length>1?'编辑冲突的历史经期':editing?'编辑经期始末':'新增经期始末'} onClose={()=>dirty?setClosing(true):back()}>
 <DraftStatus closing={closing} onContinue={()=>setClosing(false)} onDiscard={back} message={message}/>
 {frames.length>1&&<Button secondary title='返回原草稿' onPress={()=>dirty?setClosing(true):back()}/>}
 {showOverlap&&overlaps.length>0?<View accessibilityRole='alert' style={{gap:12}}>
 <AppText kind='heading'>经期日期有重叠，是否需要修改之前的记录？</AppText>
 {overlaps.length>1&&<AppText>请选择要编辑的记录。</AppText>}
 {overlaps.map(p=><View key={p.id} style={{gap:8}}><AppText>{p.start} → {p.end??(p.endPending?'结束待确认':'尚未结束')}</AppText><Button secondary title={overlaps.length>1?'编辑之前的记录 · '+p.start:'编辑之前的记录'} disabled={busy||frames.some(f=>f.draft.id===p.id)} onPress={()=>editPrevious(p)}/>{frames.some(f=>f.draft.id===p.id)&&<AppText kind='caption'>这条记录已有保留的草稿，请返回上一级修改。</AppText>}</View>)}
 <Button title='返回修改' onPress={()=>setShowOverlap(false)}/>
 </View>:<>
 {showOverlap&&<AppText>之前记录已更新，当前草稿仍保留。请确认后保存。</AppText>}
 <Field dateInput label='开始日期' value={draft.start} onChange={start=>patch({start})}/>
 <Field dateInput label='结束日期（可留空）' value={draft.end} onChange={end=>patch({end,pending:end?false:draft.pending})}/>
 <Button title='保存经期' disabled={busy} onPress={()=>void submit()}/>
 </>}
 </Sheet>;
}
function DraftStatus({closing,onContinue,onDiscard,message}:{closing:boolean;onContinue:()=>void;onDiscard:()=>void;message:string}){
 const conflict=useDataStore(s=>s.error?.includes('其他窗口已修改数据'));
 return <><DataStatus/>{message&&<AppText kind='caption'>{message}</AppText>}{conflict&&<AppText>当前输入已保留。请先复制草稿，点击上方“重新读取本地数据”，再关闭并重新打开进行编辑。</AppText>}{closing&&<View style={{gap:8}}><AppText>有内容尚未保存。</AppText><Button title='继续编辑' onPress={onContinue}/><Button secondary title='放弃草稿并关闭' onPress={onDiscard}/></View>}</>;
}
export function HistoryRecords({onClose}:{onClose:()=>void}){
 const {snapshot:{data,revision},busy,save}=useDataStore();const {colors}=useTheme();
 const [filter,setFilter]=useState(''),[target,setTarget]=useState<{date:string;id?:string;period?:boolean}|null>(null);
 const [remove,setRemove]=useState<{id:string;body:boolean;revision:number;label:string}|null>(null),[message,setMessage]=useState('');
 const items=[...data.periods.map(p=>({key:'p'+p.id,date:p.start,id:p.id,period:true,summary:'经期 · 至 '+(p.end??(p.endPending?'待确认':'未结束')),matches:!filter||(filter>=p.start&&filter<=(p.end??localToday()))})),...data.entries.map(e=>({key:'e'+e.date,date:e.date,id:e.date,period:false,summary:'每日 · '+(e.mood||'心情未记录')+' · 痛感 '+['无','轻微','中等','严重'][e.pain],matches:!filter||e.date===filter}))].filter(i=>i.matches).sort((a,b)=>b.date.localeCompare(a.date)||a.key.localeCompare(b.key));
 async function confirmDelete(){if(!remove)return;const next=remove.body?{...data,entries:data.entries.filter(e=>e.date!==remove.id)}:{...data,periods:data.periods.filter(p=>p.id!==remove.id)};if(await save(next,remove.revision)){setRemove(null);setMessage('已删除');}}
 return <><Sheet visible={!target} title='查看记录' onClose={onClose}>
 <Field dateInput label='按日期查看（留空显示全部）' value={filter} onChange={setFilter}/>
 {filter&&<Button secondary title='显示全部日期' onPress={()=>setFilter('')}/>}
 <DataStatus/>{message&&<AppText>{message}</AppText>}
 {remove&&<View style={{gap:8}}><AppText>确认删除这条记录？建议先备份。</AppText><AppText>{remove.label}</AppText><Button title='取消删除' onPress={()=>setRemove(null)}/><Button secondary title='确认删除' disabled={busy} onPress={()=>void confirmDelete()}/></View>}
 {!items.length&&<AppText>暂无记录</AppText>}
 {items.map(i=><View key={i.key} style={{flexDirection:'row',gap:4,alignItems:'center',paddingVertical:8,borderBottomWidth:1,borderColor:colors.border}}><View style={{flex:1,gap:2}}><AppText>{i.date}</AppText><AppText kind='caption'>{i.summary}</AppText></View><Pressable accessibilityRole='button' accessibilityLabel={'编辑'+(i.period?'经期 ':'每日记录 ')+i.date} onPress={()=>setTarget({date:i.date,id:i.period?i.id:undefined,period:i.period})} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><AppText kind='heading'>✎</AppText></Pressable><Pressable accessibilityRole='button' accessibilityLabel={'删除'+(i.period?'经期 ':'每日记录 ')+i.date} onPress={()=>setRemove({id:i.id,body:!i.period,revision,label:(i.period?"经期 ":"每日记录 ")+i.date})} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><AppText kind='heading'>🗑</AppText></Pressable></View>)}
 </Sheet>{target&&(target.period?<PeriodPanel date={target.date} periodId={target.id} visible onClose={()=>setTarget(null)}/>:<RecordPanel date={target.date} visible onClose={()=>setTarget(null)}/>)}</>;
}
