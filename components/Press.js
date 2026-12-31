import React, { forwardRef, useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable as Base, StyleSheet, View } from "react-native";
import { toast } from "./Dialog";
import { plainError } from "../services/plainError";

// Every button in the app. While a press is still working, a second tap does
// nothing, and a small spinner shows if it takes a moment. If it fails with nobody to say so, the person is told.
let pressedAt = 0;
const tellFailure = (problem) => toast(`That did not work. ${plainError(problem) || "Try again."}`);

export const Pressable = forwardRef(function Pressable({ onPress, children, ...props }, ref) {
  const working = useRef(false);
  const here = useRef(true);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    here.current = true;
    return () => { here.current = false; };
  }, []);
  const press = useCallback(
    (event) => {
      if (working.current) return;
      pressedAt = Date.now();
      const result = onPress(event);
      if (typeof result?.then !== "function") return;
      working.current = true;
      const wait = setTimeout(() => here.current && setSlow(true), 180);
      result.then(undefined, tellFailure).then(() => {
        clearTimeout(wait);
        working.current = false;
        if (here.current) setSlow(false);
      });
    },
    [onPress],
  );
  return (
    <Base ref={ref} {...props} onPress={onPress ? press : onPress} aria-busy={slow || undefined}>
      {slow && typeof children !== "function" ? (
        <>
          {children}
          <View pointerEvents="none" style={styles.wait}><View style={styles.dot}><ActivityIndicator size="small" color="#0B1F4B" /></View></View>
        </>
      ) : children}
    </Base>
  );
});
const styles = StyleSheet.create({
  wait: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
});

if (Platform.OS === "web" && typeof window !== "undefined")
  window.addEventListener("unhandledrejection", (event) => {
    // only what a person just asked for, not lists loading quietly
    if (Date.now() - pressedAt < 12000 && event.reason?.name !== "AbortError") {
      pressedAt = 0;
      tellFailure(event.reason);
    }
  });
