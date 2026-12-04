import { useState } from "react";
import { Pressable, View } from "react-native";
import { RecordPanel, HistoryRecords } from "@/features/records/record-screen";
import { AppText, Button, Card, Notice, Screen } from "@/components/ui";
import { buildMonth, dateKey, shiftMonth } from "@/domain/calendar";
import { useTheme } from "@/theme/tokens";
import { useDataStore } from "@/store/use-data-store";
import { predict } from "@/domain/prediction";
import { localToday } from "@/domain/dates";
import { calendarMarker } from "@/domain/calendar-markers";
import { calendarDetail } from "@/domain/calendar-detail";
import { DataStatus } from "@/components/data-status";


export default function CalendarScreen() {
  const [open,setOpen]=useState(false);
  const [history,setHistory]=useState(false);
  const { colors } = useTheme();
  const data = useDataStore((s) => s.snapshot.data);
  const forecast = predict(data, localToday());
  const [today] = useState(() => new Date());
  const [visible, setVisible] = useState(() => ({
    year: today.getFullYear(),
    month: today.getMonth(),
  }));
  const [selected, setSelected] = useState(() =>
    dateKey(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  const { year, month } = visible;
  const detail=calendarDetail(data,selected);
  const selectedEntry=detail.entry;
  const phaseColor=({menstrual:colors.periodSoft,follicular:colors.phaseSage,ovulatory:colors.phaseGold,luteal:colors.tint,uncertain:colors.background})[detail.phase];
  const cells = buildMonth(year, month);
  return (
    <Screen compact title="日历" subtitle="每一天，都可以被好好记住。">
      <DataStatus />
      <Card compact>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="上个月"
            onPress={() => setVisible(shiftMonth(year, month, -1))}
            style={{ padding: 12, minHeight: 48, minWidth: 48 }}
          >
            <AppText>‹</AppText>
          </Pressable>
          <AppText kind="heading">
            {year} 年 {month + 1} 月
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="下个月"
            onPress={() => setVisible(shiftMonth(year, month, 1))}
            style={{ padding: 12, minHeight: 48, minWidth: 48 }}
          >
            <AppText>›</AppText>
          </Pressable>
        </View>
        <View style={{ flexDirection: "row" }}>
          {["一", "二", "三", "四", "五", "六", "日"].map((day) => (
            <View key={day} style={{ flex: 1, alignItems: "center" }}>
              <AppText kind="caption">{day}</AppText>
            </View>
          ))}
        </View>
        {Array.from({ length: cells.length / 7 }, (_, row) => (
          <View key={row} style={{ flexDirection: "row" }}>
            {cells.slice(row * 7, row * 7 + 7).map((day, column) => {
              const key = day === null ? "" : dateKey(year, month, day);
              const active = selected === key;
              const mark=calendarMarker(data,forecast,key);
              const isToday=key===localToday();
              return (
                <View key={column} style={{ flex: 1 }}>
                  {day !== null && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={[key,isToday?"今天":"",mark.label,active?"已选中":""].filter(Boolean).join("，")}
                      accessibilityState={{ selected: active }}
                      onPress={() => {setSelected(key);}}
                      style={{
                        minHeight: 52,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <View style={{width:44,height:44,borderRadius:22,borderWidth:isToday||active?1:0,borderColor:colors.primary,borderStyle:active&&!isToday?"dashed":"solid",alignItems:"center",justifyContent:"center"}}>
                        <View style={{width:34,height:30,borderRadius:10,alignItems:"center",justifyContent:"center",backgroundColor:mark.recorded?colors.periodSoft:mark.expected?colors.periodPrediction:colors.surface,borderWidth:mark.expected?1:0,borderStyle:mark.expected?"dashed":"solid",borderColor:colors.accent}}>
                          <AppText>{day}</AppText>
                          {mark.recorded&&<View style={{position:"absolute",bottom:0,width:14,height:2,backgroundColor:colors.accent}}/>}
                        </View>
                      </View>
                      <View style={{height:8,justifyContent:"center"}}>{mark.logged&&<View style={{width:4,height:4,borderRadius:2,backgroundColor:colors.text}}/>}</View>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        ))}
        <AppText kind="caption">━ 已记录经期　┄ 预计经期　• 有记录</AppText>
        <Button
          secondary
          title="回到今天"
          onPress={() => {
            setVisible({ year: today.getFullYear(), month: today.getMonth() });
            setSelected(
              dateKey(today.getFullYear(), today.getMonth(), today.getDate()),
            );
          }}
        />
      </Card>
      <Card>
        <AppText kind="heading">{selected}</AppText>
        <View style={{backgroundColor:phaseColor,borderRadius:12,padding:10}}><AppText>{detail.label}</AppText></View>
        <AppText>经量：{selectedEntry?({none:"无",light:"少量",medium:"中等",heavy:"较多"})[selectedEntry.flow]:"未记录"}</AppText>
        <AppText>痛感：{selectedEntry?["无","轻微","中等","严重"][selectedEntry.pain]:"未记录"}</AppText>
        <AppText>心情：{selectedEntry?.mood||"未记录"}</AppText>
        <AppText>备注：{selectedEntry?.note||"未记录"}</AppText>
        <Button
          title="记录或编辑这一天"
          onPress={() => {
            setOpen(true);
          }}
        />
      </Card>
      <Button secondary title="查看记录" onPress={()=>setHistory(true)}/>
      {history&&<HistoryRecords onClose={()=>setHistory(false)}/>}
      <RecordPanel date={selected} visible={open} onClose={()=>setOpen(false)}/>
      <Notice>
        实线圈为今天，虚线外圈为所选日期。进行中的经期只标记已确认的开始日；预测不能用于可靠避孕。
      </Notice>
    </Screen>
  );
}
