import type { PropsWithChildren } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, View, Pressable } from "react-native";
import { AppText } from "./ui";
import { useTheme } from "@/theme/tokens";

export function Sheet({visible, onClose, children, title="记录"}: PropsWithChildren<{visible: boolean; onClose: () => void; title?:string}>) {
  const {colors} = useTheme();
  return <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView nativeID="cycle-record-sheet" style={{flex: 1, backgroundColor: colors.background}} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{padding: 16, paddingTop: 32, paddingBottom: 64, gap: 16, width: "100%", maxWidth: 600, alignSelf: "center"}}>
        <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}><AppText kind="heading">{title}</AppText><Pressable accessibilityRole="button" accessibilityLabel="关闭记录" onPress={onClose} style={{minWidth:44,minHeight:44,alignItems:"center",justifyContent:"center"}}><AppText kind="heading">×</AppText></Pressable></View>
        <View accessibilityViewIsModal style={{gap: 16}}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  </Modal>;
}
