import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Ellipse, Line, Path, Rect } from "react-native-svg";

// The lines of the place you play on, drawn behind your numbers.
// 360 x 260, kept to the right so words on the left stay easy to read.
const ART = {
  football: [["r", 210, -40, 200, 340], ["r", 330, 50, 80, 160], ["r", 372, 92, 40, 76], ["c", 210, 130, 52], ["c", 210, 130, 3, 1], ["p", "M330 98 A40 40 0 0 0 330 162"]],
  netball: [["r", 170, 20, 230, 220], ["l", 246, 20, 246, 240], ["l", 322, 20, 322, 240], ["p", "M400 60 A70 70 0 0 0 400 200"], ["c", 208, 130, 13]],
  cricket: [["e", 280, 130, 190, 150], ["e", 280, 130, 118, 92], ["r", 262, 78, 36, 104], ["l", 256, 92, 304, 92], ["l", 256, 168, 304, 168]],
  rugby: [["l", 250, 20, 250, 240], ["l", 326, 20, 326, 240], ["l", 250, 140, 326, 140], ["l", 180, 240, 400, 240], ["e", 200, 210, 26, 16]],
  hockey: [["r", 180, -30, 240, 320], ["p", "M400 10 A120 120 0 0 0 400 250"], ["p", "M400 60 A70 70 0 0 0 400 200"], ["l", 230, -30, 230, 290], ["c", 296, 130, 3, 1]],
  basketball: [["r", 300, 78, 100, 104], ["p", "M400 0 A130 130 0 0 0 400 260"], ["c", 300, 130, 40], ["c", 368, 130, 11], ["l", 382, 104, 382, 156]],
  volleyball: [["l", 160, 60, 400, 60], ["l", 160, 88, 400, 88], ["l", 160, 116, 400, 116], ["l", 190, 60, 190, 116], ["l", 224, 60, 224, 116], ["l", 258, 60, 258, 116], ["l", 292, 60, 292, 116], ["l", 326, 60, 326, 116], ["l", 176, 40, 176, 250], ["c", 286, 24, 20]],
  tennis: [["p", "M232 26 L322 26 L420 250 L150 250 Z"], ["l", 214, 68, 339, 68], ["l", 183, 170, 384, 170], ["l", 277, 68, 280, 170], ["l", 245, 26, 180, 250], ["l", 309, 26, 384, 250], ["l", 186, 112, 368, 112]],
  athletics: [["e", 380, 130, 90, 62], ["e", 380, 130, 118, 88], ["e", 380, 130, 146, 114], ["e", 380, 130, 174, 140], ["e", 380, 130, 202, 166]],
  fitness: [["c", 236, 130, 62], ["c", 236, 130, 44], ["c", 356, 130, 62], ["c", 356, 130, 44], ["l", 170, 130, 420, 130]],
  swimming: [["p", "M150 40 q15 -12 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0"], ["p", "M150 100 q15 -12 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0"], ["p", "M150 160 q15 -12 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0"], ["p", "M150 220 q15 -12 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0"]],
  boxing: [["l", 150, 74, 336, 74], ["l", 150, 118, 336, 118], ["l", 150, 162, 336, 162], ["r", 330, 40, 16, 210], ["l", 346, 74, 420, 100], ["l", 346, 118, 420, 144], ["l", 346, 162, 420, 188]],
};
export default function CourtArt({ sport }) {
  const line = { stroke: "#FFFFFF", strokeWidth: 2.5, fill: "none" };
  return (
    <View style={[StyleSheet.absoluteFill, { opacity: 0.17, pointerEvents: "none" }]} accessible={false}>
      <Svg width="100%" height="100%" viewBox="0 0 360 260" preserveAspectRatio="xMaxYMid slice">
        {(ART[sport] || ART.football).map((a, i) => {
          if (a[0] === "r") return <Rect key={i} x={a[1]} y={a[2]} width={a[3]} height={a[4]} {...line} />;
          if (a[0] === "c") return <Circle key={i} cx={a[1]} cy={a[2]} r={a[3]} {...line} {...(a[4] ? { fill: "#FFFFFF" } : {})} />;
          if (a[0] === "e") return <Ellipse key={i} cx={a[1]} cy={a[2]} rx={a[3]} ry={a[4]} {...line} />;
          if (a[0] === "l") return <Line key={i} x1={a[1]} y1={a[2]} x2={a[3]} y2={a[4]} {...line} />;
          return <Path key={i} d={a[1]} {...line} />;
        })}
      </Svg>
    </View>
  );
}
