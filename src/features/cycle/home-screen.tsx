import {useEffect,useState} from 'react';
import {Linking} from 'react-native';
import {AppText,Button,Card,Screen} from '@/components/ui';
import {DataStatus} from '@/components/data-status';
import {PeriodReview} from '@/components/period-review';
import {RecordPanel,PeriodPanel} from '@/features/records/record-screen';
import {useDataStore} from '@/store/use-data-store';
import {localToday} from '@/domain/dates';
import {cycleOverview} from '@/domain/cycle-overview';
import {knowledgeFor,sources,supplementCaution} from '@/domain/health-knowledge';
export default function HomeScreen(){
 const {snapshot:{data},ready}=useDataStore();const [open,setOpen]=useState(false),[expanded,setExpanded]=useState(false),[today,setToday]=useState(localToday);
 useEffect(()=>{const timer=setInterval(()=>setToday(localToday()),60000);return()=>clearInterval(timer);},[]);
 const [periodOpen,setPeriodOpen]=useState(false);
 const unfinished=data.periods.find(p=>p.end===null&&!p.endPending&&p.start<=today);
 const o=cycleOverview(data,today),p=o.prediction,k=knowledgeFor(o.phase);
 return <Screen title={'今天 · '+Number(today.slice(5,7))+'月'+Number(today.slice(8))+'日'} subtitle=''>
 <DataStatus/><PeriodReview/>
 <Card tinted><AppText kind='caption'>当前阶段 · {p?'估计':'尚无足够数据'}</AppText><AppText kind='heading'>{o.label}</AppText>{p&&<AppText>当前周期第 {p.cycleDay} 天</AppText>}<AppText kind='caption'>{o.detail}</AppText>
 {p&&<><AppText kind='caption'>距离下次月经预计</AppText><AppText kind='title'>{p.overdue?'请核对记录':o.remaining===0?'预计今天开始':'还有 '+o.remaining+' 天'}</AppText><AppText>预计 {p.next} 前后</AppText><AppText kind='caption'>可能范围 {p.earliest}—{p.latest}，可能提前或推迟；并非测量结果。</AppText></>}
 {!p&&<AppText>先添加经期；有记录后，在“我的”补充周期参数。</AppText>}</Card>
 <Card><AppText kind='heading'>这段时间，照顾好自己</AppText><AppText>{k.physical}</AppText>{k.advice.map(t=><AppText key={t}>{t}</AppText>)}<Button secondary title={expanded?'收起依据与注意事项':'查看依据与注意事项'} onPress={()=>setExpanded(!expanded)}/>
 {expanded&&<><AppText>{k.emotional}</AppText><AppText>{k.evidence}</AppText><AppText>{supplementCaution}</AppText><AppText>{k.safety}</AppText><AppText kind='caption'>{k.notApplicable}</AppText>{k.sourceIds.map(i=><Button secondary key={i} title={sources[i].name+' · '+sources[i].year} onPress={()=>void Linking.openURL(sources[i].url)}/>)}<AppText kind='caption'>本地知识卡片，2026-12-02文献核验；未经临床专家独立审阅。不发送个人记录，不诊断疾病。</AppText></>}
 </Card><Button title='记录' disabled={!ready} onPress={()=>setOpen(true)}/><Button secondary title={unfinished?'补填结束日期':'记录经期始末'} disabled={!ready} onPress={()=>setPeriodOpen(true)}/><PeriodPanel date={today} periodId={unfinished?.id} visible={periodOpen} onClose={()=>setPeriodOpen(false)}/><RecordPanel date={today} visible={open} onClose={()=>setOpen(false)}/></Screen>;
}
