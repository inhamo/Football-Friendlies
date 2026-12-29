import React, { forwardRef, useCallback, useRef } from "react";
import { Platform, Pressable as Base } from "react-native";
import { toast } from "./Dialog";
import { plainError } from "../services/plainError";

// Every button in the app. While a press is still working, a second tap does
// nothing; and if it fails with nobody to say so, the person is told.
let pressedAt = 0;
const tellFailure = (problem) => toast(`That did not work. ${plainError(problem) || "Try again."}`);

export const Pressable = forwardRef(function Pressable({ onPress, ...props }, ref) {
  const working = useRef(false);
  const press = useCallback(
    (event) => {
      if (working.current) return;
      pressedAt = Date.now();
      const result = onPress(event);
      if (typeof result?.then !== "function") return;
      working.current = true;
      result.then(undefined, tellFailure).then(() => {
        working.current = false;
      });
    },
    [onPress],
  );
  return <Base ref={ref} {...props} onPress={onPress ? press : onPress} />;
});

if (Platform.OS === "web" && typeof window !== "undefined")
  window.addEventListener("unhandledrejection", (event) => {
    // only what a person just asked for, not lists loading quietly
    if (Date.now() - pressedAt < 12000 && event.reason?.name !== "AbortError") {
      pressedAt = 0;
      tellFailure(event.reason);
    }
  });
