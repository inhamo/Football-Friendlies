import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

// React Native's own Alert does nothing at all in a browser, so questions and
// messages are drawn by the app. Same call as before: Alert.alert(title, message, buttons).
let ask = null;
let say = null;

export function toast(text, action) {
  if (say) say({ text, action, id: Date.now() + Math.random() });
}
export const Alert = {
  alert(title, message = "", buttons) {
    const quick = !buttons?.length && `${title}${message}`.length < 110 && !String(message).startsWith("Why:");
    if (quick) return toast(message ? `${title}. ${message}` : title);
    ask?.({ title, message, buttons: buttons?.length ? buttons : [{ text: "OK" }] });
  },
};

const FONT = { bold: "AtkinsonHyperlegibleNext_700Bold", black: "AtkinsonHyperlegibleNext_800ExtraBold", medium: "AtkinsonHyperlegibleNext_500Medium" };
const native = Platform.OS !== "web";

export function DialogHost() {
  const [open, setOpen] = useState([]);
  const [note, setNote] = useState(null);
  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    ask = (item) => setOpen((list) => [...list, item]);
    say = setNote;
    return () => {
      ask = null;
      say = null;
    };
  }, []);
  useEffect(() => {
    if (!note) return undefined;
    AccessibilityInfo.announceForAccessibility?.(note.text);
    slide.setValue(0);
    Animated.spring(slide, { toValue: 1, speed: 18, bounciness: 7, useNativeDriver: native }).start();
    // longer when there is something to press or more to read
    const timer = setTimeout(() => setNote(null), note.action ? 7000 : Math.max(3200, note.text.length * 60));
    return () => clearTimeout(timer);
  }, [note, slide]);
  const item = open[0];
  const answer = (button) => {
    setOpen((list) => list.slice(1));
    button?.onPress?.();
  };
  const cancel = item?.buttons.find((button) => button.style === "cancel");
  return (
    <>
      {item ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => answer(cancel)}>
          <View style={st.shade}>
            <View style={st.box} accessibilityRole="alert">
              <ScrollView style={{ flexGrow: 0 }}>
                <Text style={st.title}>{item.title}</Text>
                {item.message ? <Text style={st.message}>{item.message}</Text> : null}
              </ScrollView>
              <View style={st.buttons}>
                {[...item.buttons].sort((a, b) => (a.style === "cancel") - (b.style === "cancel")).map((button, index) => {
                  const quiet = button.style === "cancel";
                  const danger = button.style === "destructive";
                  return (
                    <Pressable key={`${button.text}-${index}`} onPress={() => answer(button)} style={[st.button, quiet ? st.quiet : danger ? st.danger : st.main]} accessibilityRole="button">
                      <Text style={[st.buttonText, { color: quiet ? "#0B1F4B" : danger ? "#FFFFFF" : "#0B1F4B" }]}>{button.text || "OK"}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
      {note ? (
        <Animated.View
          pointerEvents="box-none"
          style={[st.toastRow, { opacity: slide, transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }]}
        >
          <View style={st.toast} accessibilityRole="alert">
            <Text style={st.toastText}>{note.text}</Text>
            {note.action ? (
              <Pressable
                onPress={() => {
                  setNote(null);
                  note.action.run();
                }}
                style={st.toastAction}
                accessibilityRole="button"
              >
                <Text style={st.toastActionText}>{note.action.label}</Text>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </>
  );
}

const st = StyleSheet.create({
  shade: { flex: 1, alignItems: "center", justifyContent: "center", padding: 22, backgroundColor: "rgba(7,20,51,0.6)" },
  box: { width: "100%", maxWidth: 400, maxHeight: "84%", padding: 22, borderRadius: 24, borderCurve: "continuous", backgroundColor: "#FBF8F1" },
  title: { fontSize: 21, lineHeight: 27, fontFamily: FONT.black, color: "#14181F" },
  message: { marginTop: 8, fontSize: 16, lineHeight: 23, fontFamily: FONT.medium, color: "#4A5363" },
  buttons: { marginTop: 20, gap: 8 },
  button: { minHeight: 52, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  main: { backgroundColor: "#E5B611" },
  danger: { backgroundColor: "#B3121F" },
  quiet: { backgroundColor: "#E6E9F1" },
  buttonText: { fontSize: 17, fontFamily: FONT.black },
  toastRow: { position: "absolute", left: 0, right: 0, bottom: 92, alignItems: "center", paddingHorizontal: 14 },
  toast: { flexDirection: "row", alignItems: "center", gap: 14, maxWidth: 560, minHeight: 52, paddingLeft: 18, paddingRight: 8, paddingVertical: 8, borderRadius: 16, backgroundColor: "#14181F" },
  toastText: { flexShrink: 1, color: "#FFFFFF", fontSize: 15, lineHeight: 21, fontFamily: FONT.bold, paddingRight: 8 },
  toastAction: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12 },
  toastActionText: { color: "#F2C42E", fontSize: 15, fontFamily: FONT.black },
});
