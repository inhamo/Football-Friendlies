import React, { useEffect, useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { loaderLayers } from "../services/brandIntro";

// Waiting, in your own sport: its ball bounces, a runner runs, a glove punches.
export default function SportLoader({ sport, size = 84, color, style }) {
  const [time, setTime] = useState(0.3);
  useEffect(() => {
    let raf = 0;
    let begun = 0;
    let shown = 0;
    let alive = true;
    const tick = (now) => {
      begun = begun || now;
      // 30 pictures a second is plenty here and easy on small phones
      if (now - shown > 32) {
        shown = now;
        setTime((now - begun) / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((still) => {
        if (alive && !still) raf = requestAnimationFrame(tick);
      });
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <View style={[{ alignSelf: "center", width: size, height: size, overflow: "hidden" }, style]} accessible accessibilityRole="progressbar" accessibilityLabel="Loading">
      <Svg width={size} height={size}>
        {loaderLayers(sport, time, size, color).map((layer, index) => (
          <Path key={index} d={layer.d || "M0 0"} fill={layer.fill} />
        ))}
      </Svg>
    </View>
  );
}
