// Back closes the thing on top: a form, a sheet, a page. Never the whole tab.
// Works for the Android button and the browser's Back in the same way.
import { useEffect, useRef } from "react";
import { BackHandler, Platform } from "react-native";

const web = Platform.OS === "web" && typeof window !== "undefined" && Boolean(window.history?.pushState);
const layers = [];
let ours = 0; // steps we took back ourselves
const mark = (layer) => window.history.pushState({ ...window.history.state, layer: layer.depth }, "");

if (web)
  window.addEventListener("popstate", (event) => {
    if (ours > 0) {
      ours -= 1;
      event.stopImmediatePropagation();
      return;
    }
    const top = layers[layers.length - 1];
    if (!top || (event.state?.layer || 0) >= top.depth) return;
    event.stopImmediatePropagation();
    top.gone = true;
    top.close();
    // a form with steps goes one step back and stays open
    setTimeout(() => {
      if (!layers.includes(top)) return;
      top.gone = false;
      mark(top);
    }, 80);
  });

export function useBackLayer(close) {
  const latest = useRef(close);
  latest.current = close;
  const on = typeof close === "function";
  useEffect(() => {
    if (!on) return undefined;
    if (!web) {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        latest.current?.(false);
        return true;
      });
      return () => sub.remove();
    }
    const layer = { depth: (layers[layers.length - 1]?.depth || 0) + 1, close: () => latest.current?.(false), gone: false };
    layers.push(layer);
    mark(layer);
    return () => {
      layers.splice(layers.indexOf(layer), 1);
      if (layer.gone || window.history.state?.layer !== layer.depth) return;
      ours += 1;
      window.history.back();
    };
  }, [on]);
}
