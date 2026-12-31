import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Pressable, StatusBar, StyleSheet, useWindowDimensions } from "react-native";
import Svg, { Path } from "react-native-svg";
import { INTRO_END, introFrame } from "../services/brandIntro";
import AsyncStorage from "../services/storage";

// How far the opening has played in this app start. Kept outside the component
// so it carries on, instead of starting again, if the loader is remounted.
let played = 0;
// The film is played with the ball (or gloves) of the last sport chosen here.
let lastSport = null;
const readSport = Promise.race([
  AsyncStorage.getItem("grassroots.sport").catch(() => null),
  new Promise((resolve) => setTimeout(resolve, 400)),
]).then((sport) => {
  lastSport = sport || "football";
});

// Grassroots (5 s), then Layback, then Alone. If the app is still loading the last
// picture stays until it is ready. Tap to skip.
export default function BrandOpening({ onDone }) {
  const { width, height } = useWindowDimensions();
  const [time, setTime] = useState(played);
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone?.();
  };
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let alive = true;
    const timers = [];
    const tick = (now) => {
      // a busy phone slows the film down slightly rather than skipping the story
      played += last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      setTime(played);
      if (played >= INTRO_END) finish();
      raf = requestAnimationFrame(tick);
    };
    readSport
      .then(() => AccessibilityInfo.isReduceMotionEnabled())
      .catch(() => false)
      .then((still) => {
        if (!alive) return;
        if (!still) {
          raf = requestAnimationFrame(tick);
          return;
        }
        // no movement or flashes: the two finished logos, one after the other
        played = Math.max(played, 4.62);
        setTime(played);
        timers.push(
          setTimeout(() => {
            played = 7.8;
            setTime(7.8);
          }, 1500),
          setTimeout(() => {
            played = INTRO_END;
            setTime(INTRO_END);
          }, 3000),
          setTimeout(finish, 4300),
        );
      });
    // never hold the app hostage if the screen is not being drawn
    timers.push(setTimeout(finish, 16000));
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    };
  }, []);
  const frame = introFrame(time, width, height, lastSport || "football");
  return (
    <Pressable
      style={[styles.fill, { backgroundColor: frame.bg }]}
      onPress={() => {
        played = INTRO_END;
        finish();
      }}
      accessibilityRole="button"
      accessibilityLabel="Grassroots, made by Layback and Alone. Loading. Tap to skip."
    >
      <StatusBar barStyle={frame.dark ? "light-content" : "dark-content"} />
      <Svg width={width} height={height}>
        {frame.layers.map((layer, index) => (
          <Path key={index} d={layer.d || "M0 0"} fill={layer.fill} />
        ))}
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, overflow: "hidden", cursor: "auto" } });
