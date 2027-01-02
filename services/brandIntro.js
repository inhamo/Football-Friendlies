// The Grassroots opening, then the Layback signature.
//
// introFrame(t, width, height) is pure: the same time always gives the same
// picture, as a background colour plus a few filled paths. The app draws those
// with react-native-svg; the brand videos are filmed from the same function.
//
// Story: a player runs in and kicks the ball; "grass" springs up behind it; he
// runs along the letters, the last s catapults him, and he smashes the ball
// underground where "roots" bursts out. The ball is the o. He lands and is the
// t; slim roots branch out below him and a different sport grows on every tip.
// Then the ball jumps at the screen and becomes Layback.
import GLYPHS from "./brandGlyphs.json";
import SPORTS from "./brandSports.json";

const INK = "#0B1F4B";
const PAPER = "#FBF8F1";
const GOLD = "#E5B611";
const LB_NAVY = "#0B1745";
const LB_SKY = "#93C5FD";
const LB_SOFT = "#7F93C9";

export const GRASSROOTS_END = 5.0;
export const LAYBACK_START = 5.5;
export const ALONE_START = 7.9;
export const INTRO_END = 10.2;
export const PAPER_COLOR = PAPER;

// ---------------------------------------------------------------- maths
const { PI, sin, cos, exp, max, min, abs, hypot, sqrt } = Math;
const rad = (d) => (d * PI) / 180;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
const mix = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const out3 = (k) => 1 - (1 - k) ** 3;
const in2 = (k) => k * k;
const back = (k, s = 1.7) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2;
// a kick that rings and dies: starts at 1 when t = t0
const ring = (t, t0, freq, damp) =>
  t < t0 ? 0 : exp(-damp * (t - t0)) * cos(2 * PI * freq * (t - t0));
// 0 -> 1 with rubbery overshoot
const pop = (t, t0, freq = 2.1, damp = 7.5) => (t <= t0 ? 0 : 1 - ring(t, t0, freq, damp));

// ---------------------------------------------------------------- drawing
function pen(view) {
  let d = "";
  const f = (v) => (Math.round(v * 10) / 10).toString();
  const pt = (x, y) => `${f(view.ox + x * view.s)} ${f(view.oy - y * view.s)}`;
  return {
    get d() {
      return d;
    },
    // flat [x,y,x,y...] outlines, bent by fn(x,y) -> [x,y]
    outline(contours, fn) {
      for (const c of contours) {
        for (let i = 0; i < c.length; i += 2) {
          const p = fn(c[i], c[i + 1]);
          d += (i ? "L" : "M") + pt(p[0], p[1]);
        }
        d += "Z";
      }
    },
    poly(points) {
      if (!points.length) return;
      d += "M" + points.map((p) => pt(p[0], p[1])).join("L") + "Z";
    },
    ellipse(cx, cy, rx, ry, rot = 0, n = 40) {
      const pts = [];
      const c = cos(rot);
      const s = sin(rot);
      for (let i = 0; i < n; i++) {
        const a = (-2 * PI * i) / n;
        const x = rx * cos(a);
        const y = ry * sin(a);
        pts.push([cx + x * c - y * s, cy + x * s + y * c]);
      }
      this.poly(pts);
    },
    // tapered limb with round ends
    limb(x1, y1, r1, x2, y2, r2, fn) {
      const a = Math.atan2(y2 - y1, x2 - x1);
      const pts = [];
      const N = 9;
      for (let i = 0; i <= N; i++) {
        const q = a - PI / 2 - (PI * i) / N;
        pts.push([x1 + r1 * cos(q), y1 + r1 * sin(q)]);
      }
      for (let i = 0; i <= N; i++) {
        const q = a + PI / 2 - (PI * i) / N;
        pts.push([x2 + r2 * cos(q), y2 + r2 * sin(q)]);
      }
      this.poly(fn ? pts.map((p) => fn(p[0], p[1])) : pts);
    },
  };
}

// ---------------------------------------------------------------- the player
// Angles: 0 hangs straight down, + swings forward (right). Lean: + tips right.
const LEG = 152;
const TORSO = 235;
const ARM = 118;
const POSE = {
  tee: { lean: 0, head: 0, a1: -99, a2: -97, b1: 99, b2: 97, l1: 0, l2: 0, r1: 0, r2: 0, split: 27, foot: 0, hip: 300, tee: 1 },
  windup: { lean: 6, head: 6, a1: 78, a2: 118, b1: -88, b2: -70, l1: -62, l2: -132, r1: 16, r2: 2, split: 16, foot: 1, hip: 295, tee: 0 },
  kick: { lean: -20, head: 4, a1: -82, a2: -110, b1: 66, b2: 96, l1: 66, l2: 78, r1: -10, r2: -20, split: 12, foot: 1, hip: 298, tee: 0 },
  follow: { lean: -10, head: 4, a1: -60, a2: -80, b1: 40, b2: 80, l1: 96, l2: 100, r1: -4, r2: -16, split: 12, foot: 1, hip: 302, tee: 0 },
  crouch: { lean: 30, head: 22, a1: -66, a2: -50, b1: -80, b2: -62, l1: 82, l2: -48, r1: 74, r2: -52, split: 24, foot: 1, hip: 150, tee: 0 },
  launch: { lean: 2, head: -6, a1: 138, a2: 162, b1: -138, b2: -162, l1: -6, l2: -16, r1: 8, r2: -8, split: 26, foot: 1, hip: 300, tee: 0 },
  tuck: { lean: 34, head: 34, a1: 60, a2: 104, b1: 48, b2: 96, l1: 118, l2: -14, r1: 106, r2: -22, split: 20, foot: 0.4, hip: 220, tee: 0 },
  chamber: { lean: -14, head: 10, a1: -112, a2: -128, b1: 112, b2: 132, l1: 104, l2: 20, r1: 24, r2: -70, split: 20, foot: 1, hip: 300, tee: 0 },
  stomp: { lean: 14, head: 16, a1: -104, a2: -132, b1: 108, b2: 136, l1: 10, l2: 8, r1: 84, r2: -48, split: 20, foot: 1, hip: 300, tee: 0 },
  punchBack: { lean: -4, head: 6, a1: 70, a2: 128, b1: -62, b2: 60, l1: 30, l2: 4, r1: -34, r2: -52, split: 16, foot: 1, hip: 290, tee: 0 },
  punch: { lean: 20, head: -6, a1: -40, a2: 70, b1: 92, b2: 90, l1: 42, l2: 4, r1: -44, r2: -56, split: 14, foot: 1, hip: 276, tee: 0 },
  swingBack: { lean: -8, head: 8, a1: 40, a2: 80, b1: -100, b2: -140, l1: 30, l2: 2, r1: -30, r2: -50, split: 16, foot: 1, hip: 290, tee: 0 },
  drive: { lean: 20, head: 8, a1: 20, a2: 44, b1: 50, b2: 52, l1: 44, l2: 4, r1: -40, r2: -56, split: 14, foot: 1, hip: 276, tee: 0 },
  forehand: { lean: 14, head: 0, a1: -70, a2: -96, b1: 88, b2: 88, l1: 42, l2: 4, r1: -40, r2: -56, split: 14, foot: 1, hip: 280, tee: 0 },
  spikeBack: { lean: -14, head: 4, a1: 100, a2: 120, b1: -150, b2: -100, l1: 24, l2: 2, r1: -26, r2: -48, split: 16, foot: 1, hip: 294, tee: 0 },
  spike: { lean: 14, head: -4, a1: -30, a2: -10, b1: 118, b2: 112, l1: 40, l2: 4, r1: -40, r2: -56, split: 14, foot: 1, hip: 284, tee: 0 },
  raise: { lean: -16, head: 12, a1: 100, a2: 130, b1: 172, b2: 200, l1: 40, l2: -40, r1: -20, r2: -80, split: 20, foot: 1, hip: 300, tee: 0 },
  smash: { lean: 34, head: 20, a1: -80, a2: -110, b1: 38, b2: 30, l1: -20, l2: -70, r1: -40, r2: -96, split: 20, foot: 1, hip: 300, tee: 0 },
  fall: { lean: 0, head: 0, a1: -118, a2: -142, b1: 118, b2: 142, l1: -30, l2: 4, r1: 30, r2: -4, split: 44, foot: 0.3, hip: 300, tee: 0 },
  squat: { lean: 0, head: 0, a1: -58, a2: -26, b1: 58, b2: 26, l1: -74, l2: 32, r1: 74, r2: -32, split: 34, foot: 0, hip: 160, tee: 0 },
};
function runPose(phase, power = 1) {
  const leg = (p) => {
    const thigh = 8 + 52 * power * sin(p);
    const flex = 14 + 82 * power * max(0, cos(p)) ** 1.3;
    return [thigh, thigh - flex];
  };
  const [l1, l2] = leg(phase);
  const [r1, r2] = leg(phase + PI);
  const arm = (p) => [-56 * power * sin(p) - 4, -56 * power * sin(p) + 74];
  const [a1, a2] = arm(phase);
  const [b1, b2] = arm(phase + PI);
  return { lean: 15 * power, head: 8, a1, a2, b1, b2, l1, l2, r1, r2, split: 10, foot: 1, hip: 296 + 26 * abs(sin(phase)), tee: 0 };
}
const blend = (a, b, k) => {
  const o = {};
  for (const key in a) o[key] = mix(a[key], b[key], k);
  return o;
};

// base = where the feet meet the ground; rot spins about the hip
function drawPlayer(ink, p, { x, y, rot = 0, sx = 1, sy = 1, arm = 1 }) {
  const hy = p.hip;
  const tee = clamp(p.tee || 0); // settles into a slim t
  const c = cos(rad(-rot));
  const s = sin(rad(-rot));
  const fn = (px, py) => {
    const qx = px * c - (py - hy) * s;
    const qy = px * s + (py - hy) * c + hy;
    return [x + qx * sx, y + qy * sy];
  };
  const down = (x0, y0, a, len) => [x0 + sin(rad(a)) * len, y0 - cos(rad(a)) * len];
  const nx = sin(rad(p.lean)) * TORSO;
  const ny = hy + cos(rad(p.lean)) * TORSO;
  for (const [side, t1, t2] of [[-1, p.l1, p.l2], [1, p.r1, p.r2]]) {
    const h = [side * p.split, hy];
    const k = down(h[0], h[1], t1, LEG);
    const f = down(k[0], k[1], t2, LEG);
    ink.limb(h[0], h[1], mix(60, 42, tee), k[0], k[1], mix(53, 38, tee), fn);
    ink.limb(k[0], k[1], mix(53, 38, tee), f[0], f[1], mix(48, 36, tee), fn);
    if (p.foot > 0.05) {
      const toe = down(f[0], f[1], t2 + 78, 62 * p.foot);
      ink.limb(f[0], f[1], 46, toe[0], toe[1], 36, fn);
    }
  }
  ink.limb(0, hy, mix(92, 66, tee), nx, ny - mix(20, 40, tee), mix(92, 74, tee), fn);
  const shx = nx * 0.92;
  const shy = hy + (ny - hy) * 0.92;
  const hands = [];
  for (const [a1, a2] of [[p.a1, p.a2], [p.b1, p.b2]]) {
    const e = down(shx, shy, a1, ARM * arm);
    const h = down(e[0], e[1], a2, ARM * arm);
    ink.limb(shx, shy, mix(62, 48, tee), e[0], e[1], mix(57, 44, tee), fn);
    ink.limb(e[0], e[1], mix(57, 44, tee), h[0], h[1], mix(52, 40, tee), fn);
    hands.push([h[0], h[1], a2]);
  }
  const ha = rad(p.lean + p.head);
  const head = fn(nx + sin(ha) * 196, ny + cos(ha) * 196);
  ink.ellipse(head[0], head[1], 104 * sx, 104 * sy, rad(-rot));
  return { hands, fn };
}

// ---------------------------------------------------------------- the sports
const SHAPES = { football: "football", rugby: "rugby", netball: "netball", basketball: "basketball", volleyball: "volleyball", cricket: "cricket", hockey: "hockey", tennis: "tennis", padel: "tennis", boxing: "boxing", athletics: "watch", fitness: "plate", swimming: "ring" };

// what he holds, drawn from the leading hand
function drawTool(tool, ink, gold, { hands, fn }, tee = 0) {
  if (tool === "gloves") {
    for (const [x, y, ang] of hands) {
      const d = [sin(rad(ang)), -cos(rad(ang))];
      gold.limb(x - d[0] * 6, y - d[1] * 6, 74, x + d[0] * 34, y + d[1] * 34, 88, fn);
      ink.limb(x - d[0] * 74 - d[1] * 62, y - d[1] * 74 + d[0] * 62, 13, x - d[0] * 74 + d[1] * 62, y - d[1] * 74 - d[0] * 62, 13, fn);
    }
    return;
  }
  if (!tool || tee > 0.05) return;
  const [x, y, ang] = hands[1];
  const a = ang + 8;
  const at = (len, side = 0) => [x + sin(rad(a)) * len + cos(rad(a)) * side, y - cos(rad(a)) * len + sin(rad(a)) * side];
  const line = (p, r1, q, r2, to = ink) => to.limb(p[0], p[1], r1, q[0], q[1], r2, fn);
  if (tool === "bat") {
    line(at(-40), 17, at(120), 17);
    line(at(140), 46, at(350), 54, gold);
  } else if (tool === "stick") {
    line(at(-40), 19, at(300), 22, gold);
    line(at(300), 24, at(318, 76), 26, gold);
  } else if (tool === "paddle") {
    // a padel bat: short handle, solid face with holes
    line(at(-40), 20, at(130), 17);
    const ring = (len, side, rx, ry, way) => Array.from({ length: 30 }, (_, i) => at(len + ry * sin((way * 2 * PI * i) / 30), side + rx * cos((way * 2 * PI * i) / 30))).map((p) => fn(p[0], p[1]));
    ink.poly(ring(232, 0, 100, 122, -1));
    for (const [len, side] of [[232, 0], [232, -46], [232, 46], [284, -25], [284, 25], [180, -25], [180, 25]]) ink.poly(ring(len, side, 12, 12, 1));
  } else {
    line(at(-30), 18, at(110), 15);
    const c = at(225);
    const loop = (rx, ry) => Array.from({ length: 36 }, (_, i) => {
      const q = (-2 * PI * i) / 36;
      return at(225 + ry * sin(q), rx * cos(q));
    }).map((p) => fn(p[0], p[1]));
    ink.poly(loop(104, 128));
    ink.poly(loop(82, 106).reverse());
    for (const k of [-0.5, 0, 0.5]) {
      line(at(225 - 106 * sqrt(1 - k * k), 82 * k), 4, at(225 + 106 * sqrt(1 - k * k), 82 * k), 4);
      line(at(225 + 106 * k, -82 * sqrt(1 - k * k)), 4, at(225 + 106 * k, 82 * sqrt(1 - k * k)), 4);
    }
    void c;
  }
}

// ---------------------------------------------------------------- layout
const TOP = 935; // baseline of "grass"; "roots" stands on 0
const XH = 561; // height of the small letters
const R = 292; // the ball as an o
const r0 = 165; // the ball in play
// Balls next to a football, as in real life; the three small ones are drawn a
// touch bigger than true (a tennis ball is 0.3 of a football) so they are seen.
const SIZES = { basketball: 1.09, volleyball: 0.95, rugby: 1.05, tennis: 0.36, cricket: 0.37, hockey: 0.37 };
const ballSize = (shape) => SIZES[shape] || 1;
const TOPROW = [["g", 0], ["r", 672], ["a", 1096], ["s", 1766], ["s", 2324]];
const BALL = [1430, 288];
const TX = 1962; // the t stands here
const LOWROW = [["r", 40], ["o", 482], ["s", 2262]];
const WORD_W = 2850;

// ---------------------------------------------------------------- timing
const T_KICK = 0.72;
const T_GO = 0.8;
const BOUNCE = [[1.02, 330], [1.24, 1020], [1.46, 1800], [1.68, 2560]];
const BORN = [0.99, 1.08, 1.22, 1.38, 1.6];
const STEPS = [[1.3, 330], [1.45, 860], [1.6, 1400], [1.75, 2020], [1.92, 2590]];
const T_CROUCH = 1.92;
const T_LAUNCH = 2.24;
const T_MEET = 2.66;
const MEET = [2060, TOP + 1900];
const T_SLAM = 2.86;
const T_LAND = 3.24;
const T_TAG = 3.95;

function arc(t, a, b, height) {
  const k = seg(t, a[0], b[0]);
  return [mix(a[1], b[1], k), mix(a[2], b[2], k) + 4 * height * k * (1 - k)];
}

function ballAt(t) {
  const g = TOP + r0;
  const high = TOP + 225;
  if (t < 0.3) return [20, mix(TOP + 1900, g, in2(t / 0.3))];
  if (t < T_KICK) return arc(t, [0.3, 20, g], [T_KICK, 20, high], 330);
  if (t < T_GO) return [20 + 26 * seg(t, T_KICK, T_GO), high];
  let from = [T_GO, 46, high];
  for (const [bt, bx] of BOUNCE) {
    if (t < bt) return arc(t, from, [bt, bx, g], from[0] === T_GO ? 60 : 190);
    from = [bt, bx, g];
  }
  if (t < T_MEET) {
    const k = seg(t, 1.68, T_MEET);
    return [mix(2560, MEET[0], k), mix(g, MEET[1], 1 - (1 - k) ** 2)];
  }
  if (t < T_MEET + 0.07) return [MEET[0], MEET[1] - 40];
  if (t < T_SLAM) {
    const k = seg(t, T_MEET + 0.07, T_SLAM);
    return [mix(MEET[0], BALL[0], k), mix(MEET[1], BALL[1], k ** 1.3)];
  }
  return BALL;
}

function playerAt(t) {
  const WIND = POSE.windup;
  const HIT = POSE.kick;
  const stand = -440;
  const [mx, my] = [40, 40];
  if (t < 0.56) {
    // sprint in; the plant foot arrives just behind the ball
    const k = seg(t, 0, 0.56);
    return { x: mix(-2050, stand - 120, k), y: TOP, pose: runPose(t * 25 - 0.4) };
  }
  if (t < T_KICK) {
    const k = seg(t, 0.56, T_KICK);
    const x = mix(stand - 120, stand, out3(k));
    const p = k < 0.55 ? blend(runPose(0.56 * 25 - 0.4), WIND, out3(k / 0.55)) : blend(WIND, HIT, in2((k - 0.55) / 0.45));
    return { x, y: TOP, pose: p };
  }
  if (t < T_GO) return { x: stand, y: TOP, pose: HIT, sx: 1.05, sy: 0.97 };
  if (t < 0.96) {
    const k = seg(t, T_GO, 0.96);
    return { x: mix(stand, -330, k), y: TOP + 60 * sin(PI * k), pose: blend(HIT, POSE.follow, out3(k)) };
  }
  // run and leap up onto the letters, then along the tops
  if (t < STEPS[0][0]) {
    const k = seg(t, 0.96, STEPS[0][0]);
    const p = blend(POSE.follow, runPose(2.2 + k * 5, 1.15), clamp(k * 3));
    return { x: mix(-330, STEPS[0][1], k), y: TOP + XH * out3(k) + 430 * 4 * k * (1 - k) * 0.6, pose: p };
  }
  if (t < T_CROUCH) {
    let i = 0;
    while (i < STEPS.length - 2 && t >= STEPS[i + 1][0]) i++;
    const [a, ax] = STEPS[i];
    const [b, bx] = STEPS[i + 1];
    const k = seg(t, a, b);
    return { x: mix(ax, bx, k), y: TOP + XH + 150 * 4 * k * (1 - k) - dip(t, i) * (1 - k), pose: runPose(PI * (i + k) - 0.4, 1.12) };
  }
  if (t < T_LAUNCH) {
    const k = seg(t, T_CROUCH, T_LAUNCH);
    const bend = boardBend(t);
    const top = boardTop(bend);
    const p = blend(runPose(PI * 4 - 0.4), POSE.crouch, out3(clamp(k * 2.4)));
    return { x: 2590 + top[0], y: TOP + top[1], pose: p, rot: bend * 26 };
  }
  if (t < T_MEET) {
    const k = seg(t, T_LAUNCH, T_MEET);
    const x = mix(2620, MEET[0] + mx, k) + 420 * sin(PI * k);
    const y = mix(TOP + XH, MEET[1] + my, 1 - (1 - k) ** 2);
    let p;
    if (k < 0.22) p = blend(POSE.crouch, POSE.launch, out3(k / 0.22));
    else if (k < 0.45) p = blend(POSE.launch, POSE.tuck, out3((k - 0.22) / 0.23));
    else if (k < 0.78) p = blend(POSE.tuck, POSE.chamber, inOut((k - 0.45) / 0.33));
    else p = blend(POSE.chamber, POSE.stomp, in2((k - 0.78) / 0.22));
    return { x, y, pose: p, rot: -360 * inOut(seg(k, 0.12, 0.8)), sx: 1 - 0.12 * ring(t, T_LAUNCH, 2, 9), sy: 1 + 0.2 * ring(t, T_LAUNCH, 2, 9) };
  }
  if (t < T_MEET + 0.07) return { x: MEET[0] + mx, y: MEET[1] + my, pose: POSE.stomp };
  if (t < T_LAND) {
    const k = seg(t, T_MEET + 0.07, T_LAND);
    // hang for a moment, look down, then drop
    const fall = clamp((k - 0.3) / 0.7);
    const y = k < 0.3 ? MEET[1] + my + 130 * sin((PI / 2) * (k / 0.3)) : mix(MEET[1] + my + 130, 0, fall ** 1.8);
    return { x: mix(MEET[0] + mx, TX, out3(k)), y, pose: blend(POSE.stomp, POSE.fall, out3(clamp(k * 2.6))), sy: 1 + 0.16 * fall, sx: 1 - 0.08 * fall };
  }
  return standAsT(t);
}
function standAsT(t) {
  // land, squash, rise into the t
  const u = t - T_LAND;
  const up = pop(t, T_LAND + 0.13, 1.9, 6.5);
  const p = blend(POSE.squat, POSE.tee, u < 0.13 ? 0 : up);
  const cheer = ring(t, T_LAND + 0.2, 1.5, 3.2);
  p.a1 -= 22 * cheer;
  p.a2 -= 34 * cheer;
  p.b1 += 22 * cheer;
  p.b2 += 34 * cheer;
  // breathing while it holds
  const idle = sin((t - 4) * 3.4) * seg(t, 3.9, 4.2);
  p.a2 -= 5 * idle;
  p.b2 += 5 * idle;
  p.head = 7 * sin((t - 4) * 2.2) * seg(t, 4, 4.3);
  const flat = u < 0.13 ? 1 - 0.22 * sin((PI * u) / 0.26) : 1;
  return { x: TX, y: 0, pose: p, sx: 2 - flat, sy: flat };
}

const dip = (t, i) => {
  const u = t - STEPS[i][0];
  return u < 0 ? 0 : 110 * exp(-9 * u) * cos(20 * u);
};
// the last s is a diving board: it bends under him, then whips straight
function boardBend(t) {
  if (t < T_CROUCH) return 0;
  if (t < T_LAUNCH) return 1.0 * out3(seg(t, T_CROUCH, T_LAUNCH - 0.06));
  return ring(t, T_LAUNCH, 3.2, 6.5);
}
const boardTop = (b) => {
  const a = 0.95 * b;
  return [sin(a) * XH * 0.52, XH * (0.42 + 0.58 * cos(a)) - 60 * b];
};

// ---------------------------------------------------------------- letters
function letterFn(row, i, t, scene) {
  const top = row === "top";
  const [ch, x0] = top ? TOPROW[i] : LOWROW[i];
  const w = GLYPHS.big[ch].a;
  const cx = x0 + w / 2;
  const born = top ? (scene ? scene.born : BORN)[i] : [T_SLAM + 0.07, T_SLAM + 0.02, T_LAND + 0.05][i];
  if (t < born) return null;
  // sprout: thin and tall out of the ground, then settle
  const g = pop(t, born, 2.3, 7.2);
  let sy = max(0.02, g);
  let sx = clamp(1 - (g - 1) * 0.55, 0.72, 1.4);
  let dx = 0;
  let dy = 0;
  let skew = 0.34 * ring(t, born, 2, 6) * (top || i === 2 ? 1 : -1);
  let bend = 0;
  if (top) {
    if (scene?.push) dy += scene.push(i, cx, t);
    (scene ? [] : STEPS).forEach(([st, stx], n) => {
      if (n > 3 || abs(stx - cx) > 330) return;
      const u = t - st;
      if (u <= 0) return;
      const q = exp(-8 * u) * cos(2 * PI * 2.6 * u) * clamp(u / 0.03);
      sy *= 1 - 0.26 * q;
      sx *= 1 + 0.16 * q;
    });
    if (i === 4 && !scene) bend = boardBend(t);
    // the ball, then the player, burst down through the gap and part the row
    for (const [hit, hx, left, right] of [[T_SLAM - 0.075, 1757, 270, 170], [T_LAND - 0.13, 1757, 190, 460]]) {
      const away = cx < hx ? -1 : 1;
      const power = away < 0 ? left : right;
      const near = exp(-(((cx - hx) / 1300) ** 2));
      const u = t - hit;
      if (u > -0.05) {
        const open = u < 0.05 ? clamp((u + 0.05) / 0.1) : exp(-6.5 * (u - 0.05)) * cos(2 * PI * 1.7 * (u - 0.05));
        dx += away * power * near * open;
        skew += away * 0.3 * near * open;
        dy += 70 * near * max(0, open);
      }
    }
  }
  // the landing shakes everything in a wave
  const wave = t - T_LAND - abs(cx - TX) / 9000 - (top ? 0.05 : 0);
  if (wave > 0) {
    dy += 150 * exp(-6 * wave) * abs(sin(9.5 * wave));
    skew += 0.1 * exp(-5 * wave) * sin(15 * wave) * (cx < TX ? -1 : 1);
  }
  const base = top ? TOP : 0;
  return (x, y) => {
    let px = (x0 + x - cx) * sx;
    let py = y * sy;
    px += skew * py;
    if (bend) {
      // curl to the right around the foot of the letter
      const h = XH * sy;
      const a = 0.95 * bend * (max(0, py) / h);
      const ax = px;
      px = ax * cos(a) + sin(a) * py * 0.52;
      py = py * (0.42 + 0.58 * cos(a)) - ax * sin(a) * 0.55;
    }
    return [cx + px + dx, base + py + dy];
  };
}

// ---------------------------------------------------------------- the ball
function drawBall(gold, ink, x, y, r, rot, sx, sy) {
  const fn = (px, py) => [x + px * sx, y + py * sy];
  gold.ellipse(x, y, r * sx, r * sy, 0, 56);
  const penta = (cx, cy, pr, a0) => Array.from({ length: 5 }, (_, k) => [cx + pr * cos(a0 - (k * 2 * PI) / 5), cy + pr * sin(a0 - (k * 2 * PI) / 5)]);
  const rim = r * 0.905;
  const clip = (p) => {
    const l = hypot(p[0], p[1]);
    return l > rim ? [(p[0] * rim) / l, (p[1] * rim) / l] : p;
  };
  const a = rad(90) + rot;
  ink.poly(penta(0, 0, r * 0.36, a).map((p) => fn(p[0], p[1])));
  for (let k = 0; k < 5; k++) {
    const q = a + rad(36 + k * 72);
    const corners = penta(cos(q) * r * 0.93, sin(q) * r * 0.93, r * 0.37, q + PI);
    const pts = [];
    corners.forEach((c, n) => {
      const d = corners[(n + 1) % 5];
      for (let m = 0; m < 6; m++) pts.push(clip([mix(c[0], d[0], m / 6), mix(c[1], d[1], m / 6)]));
    });
    ink.poly(pts.map((p) => fn(p[0], p[1])));
  }
}

// Any sport's ball, plate, watch or ring, in the brand's two colours.
const ringLine = (cx, cy, r, a0 = 0, a1 = 360, n = 40) =>
  Array.from({ length: n + 1 }, (_, i) => [cx + r * cos(rad(mix(a0, a1, i / n))), cy + r * sin(rad(mix(a0, a1, i / n)))]);
function drawSport(shape, gold, ink, x, y, r, rot, sx, sy, t = 0) {
  if (shape === "football") return drawBall(gold, ink, x, y, r, rot, sx, sy);
  const c = cos(rot);
  const s = sin(rot);
  const oval = shape === "rugby" ? [1.14, 0.76] : [1, 1];
  const put = (u, v) => {
    const px = u * r * oval[0];
    const py = v * r * oval[1];
    return [x + (px * c - py * s) * sx, y + (px * s + py * c) * sy];
  };
  const disc = (to, u, v, q, hole = false) => {
    const pts = ringLine(u, v, q, 360, 0, 52).slice(1).map((p) => put(p[0], p[1]));
    to.poly(hole ? pts.reverse() : pts);
  };
  // a drawn line, kept inside the ball
  const line = (pts, w = 0.045, edge = 0.97) => {
    let run = [];
    const flush = () => {
      if (run.length > 1) {
        const L = [];
        const Q = [];
        run.forEach((p, i) => {
          const q0 = run[max(0, i - 1)];
          const q1 = run[min(run.length - 1, i + 1)];
          const l = hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1;
          const nx = (-(q1[1] - q0[1]) / l) * w;
          const ny = ((q1[0] - q0[0]) / l) * w;
          L.push(put(p[0] + nx, p[1] + ny));
          Q.push(put(p[0] - nx, p[1] - ny));
        });
        ink.poly(L.concat(Q.reverse()));
      }
      run = [];
    };
    for (const p of pts) hypot(p[0], p[1]) <= edge ? run.push(p) : flush();
    flush();
  };
  const straight = (x1, y1, x2, y2, n = 60) => Array.from({ length: n + 1 }, (_, i) => [mix(x1, x2, i / n), mix(y1, y2, i / n)]);
  const symbol = (name, size) => {
    const k = (2 * size) / 1000;
    ink.outline(SPORTS[name], (px, py) => put(px * k, py * k));
  };
  if (shape === "ring") {
    disc(gold, 0, 0, 1);
    disc(gold, 0, 0, 0.48, true);
    for (let q = 0; q < 4; q++) {
      const a0 = 26 + q * 90;
      const outer = ringLine(0, 0, 1, a0 + 38, a0, 12);
      const inner = ringLine(0, 0, 0.48, a0, a0 + 38, 12);
      ink.poly(outer.concat(inner).map((p) => put(p[0], p[1])));
    }
    return;
  }
  if (shape === "watch") {
    gold.poly([[-0.17, 0.9], [0.17, 0.9], [0.17, 1.24], [-0.17, 1.24]].reverse().map((p) => put(p[0], p[1])));
    disc(gold, 0, 0, 1);
    line(ringLine(0, 0, 0.8, 0, 360, 60), 0.06);
    for (let k = 0; k < 12; k++) {
      const a = rad(k * 30);
      line(straight(cos(a) * 0.56, sin(a) * 0.56, cos(a) * 0.68, sin(a) * 0.68, 4), 0.03);
    }
    const h = rad(90) - rot - t * 5;
    line(straight(0, 0, cos(h) * 0.52, sin(h) * 0.52, 6), 0.055);
    disc(ink, 0, 0, 0.12);
    return;
  }
  disc(gold, 0, 0, 1);
  if (shape === "basketball") {
    line(straight(-1, 0, 1, 0));
    line(straight(0, -1, 0, 1));
    line(ringLine(-1.28, 0, 0.88, -70, 70, 80));
    line(ringLine(1.28, 0, 0.88, 110, 250, 80));
  } else if (shape === "tennis") {
    line(ringLine(-1.22, 0, 0.92, -80, 80, 80), 0.06);
    line(ringLine(1.22, 0, 0.92, 100, 260, 80), 0.06);
  } else if (shape === "netball") {
    line(straight(-1, 0, 1, 0));
    for (const k of [-0.52, 0.52]) {
      line(Array.from({ length: 61 }, (_, i) => { const v = mix(-1, 1, i / 60); return [k * sqrt(max(0, 1 - v * v)), v]; }));
      line(Array.from({ length: 61 }, (_, i) => { const u = mix(-1, 1, i / 60); return [u, k * 1.02 + k * 0.16 * u * u]; }));
    }
  } else if (shape === "cricket") {
    for (const k of [-0.12, 0.12]) line(straight(k, -1, k, 1), 0.03);
    for (let v = -0.84; v < 0.9; v += 0.14) for (const k of [-1, 1]) line(straight(k * 0.2, v, k * 0.36, v + 0.05, 4), 0.028);
  } else if (shape === "hockey") {
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const u = i * 0.29 + (j % 2 ? 0.145 : 0);
      const v = j * 0.25;
      if (hypot(u, v) < 0.84) disc(ink, u, v, 0.062);
    }
  } else if (shape === "rugby") {
    line(straight(-0.5, 0, 0.5, 0), 0.035);
    for (const k of [-0.36, -0.18, 0, 0.18, 0.36]) line(straight(k, -0.17, k, 0.17, 6), 0.03);
    for (const k of [-1, 1]) line(Array.from({ length: 41 }, (_, i) => { const v = mix(-1, 1, i / 40); return [k * (0.7 - 0.1 * (1 - v * v)), v]; }), 0.05, 0.985);
  } else if (shape === "plate") {
    line(ringLine(0, 0, 0.8, 0, 360, 60), 0.045);
    for (const q of [0, 120, 240]) line(ringLine(0, 0, 0.5, q + 24, q + 96, 20), 0.095);
    disc(ink, 0, 0, 0.17);
  } else if (shape === "volleyball") symbol("volleyball", 0.9);
  else symbol("boxing-glove", 0.6);
}

// ---------------------------------------------------------------- effects
const HASH = (n) => {
  const v = sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
function spikes(ink, t, t0, x, y, inner, reach, count, dur = 0.4) {
  const k = seg(t, t0, t0 + dur);
  if (t < t0 || k >= 1) return;
  const q = out3(k);
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.6 * HASH(i + count)) / count) * 2 * PI;
    const from = inner + reach * q * (0.7 + 0.6 * HASH(i + 3));
    const len = reach * 0.42 * (0.6 + HASH(i + 9)) * (1 - k) ** 0.7;
    const wide = 24 * (1 - k * 0.7);
    const c = cos(a);
    const s = sin(a);
    ink.poly([
      [x + c * from, y + s * from],
      [x + c * (from + len * 0.6) - s * wide, y + s * (from + len * 0.6) + c * wide],
      [x + c * (from + len), y + s * (from + len)],
      [x + c * (from + len * 0.6) + s * wide, y + s * (from + len * 0.6) - c * wide],
    ]);
  }
}
// comic starburst, outline only
function burst(ink, x, y, size, line, seed) {
  const N = 13;
  const at = (grow) =>
    Array.from({ length: N * 2 }, (_, i) => {
      const a = (-i / (N * 2)) * 2 * PI + seed;
      const r = (i % 2 ? 0.56 : 0.85 + 0.42 * HASH(i + seed * 10)) * size + grow;
      return [x + r * cos(a), y + r * sin(a)];
    });
  ink.poly(at(line));
  ink.poly(at(-line * 0.9).reverse());
}
function dust(ink, t, t0, x, y, spread, size = 1) {
  const k = seg(t, t0, t0 + 0.42);
  if (t < t0 || k >= 1) return;
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    const d = side * (90 + spread * out3(k) * (0.45 + 0.65 * HASH(i + 20)));
    const h = 26 + 130 * size * sin(PI * min(1, k * 1.1)) * HASH(i + 5);
    const l = (70 + 60 * HASH(i)) * size * (1 - k);
    const a = side * (0.5 - k);
    ink.poly([
      [x + d, y + h],
      [x + d + side * l * 0.6, y + h + 26 * size * (1 - k) + a * 20],
      [x + d + side * l * 1.25, y + h - 8],
      [x + d + side * l * 0.55, y + h - 12 * size * (1 - k)],
    ]);
  }
}
function trail(ink, t) {
  if (t < T_GO + 0.06 || t > T_SLAM + 0.12) return;
  const step = 0.034;
  const live = min(t, T_SLAM) - 0.05;
  for (let n = Math.floor(live / step); n > (t - 0.62) / step; n--) {
    const q = n * step;
    if (q < T_GO + 0.02) break;
    const a = ballAt(q);
    const b = ballAt(q + step * 0.45);
    const age = (t - q) / 0.62;
    ink.limb(a[0], a[1], 15 * (1 - age), b[0], b[1], 15 * (1 - age));
  }
}
// A slim, branching root tree. Runners leave the player's feet; every tip
// feeds one sport. Points are absolute; `w` is half the thickness.
const bez = (c, u) => {
  const m = 1 - u;
  return [0, 1].map((n) => m ** 3 * c[0][n] + 3 * m * m * u * c[1][n] + 3 * m * u * u * c[2][n] + u ** 3 * c[3][n]);
};
function strand(ink, c, w0, w1, k) {
  if (k <= 0) return;
  const L = [];
  const Q = [];
  const N = 22;
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * k;
    const p = bez(c, u);
    const a = bez(c, max(0, u - 0.02));
    const b = bez(c, min(1, u + 0.02));
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // flared where it leaves the foot, slim soon after, pointed while growing
    const h = (w1 + (w0 - w1) * (1 - u) ** 5) * (k < 1 ? min(1, (1 - i / N) * 4 + 0.15) : 1);
    const nx = (-(b[1] - a[1]) / l) * h;
    const ny = ((b[0] - a[0]) / l) * h;
    L.push([p[0] + nx, p[1] + ny]);
    Q.push([p[0] - nx, p[1] - ny]);
  }
  ink.poly(L.concat(Q.reverse()));
}
const RUN_L = [[TX - 60, 24], [TX - 300, -190], [900, -60], [207, -280]];
const RUN_R = [[TX + 60, 24], [TX + 260, -170], [2560, -60], [2745, -630]];
const from = (c, u, ...rest) => [bez(c, u), ...rest];
// [curve, base half-width, tip half-width, starts, takes]
const STRANDS = [
  [RUN_L, 62, 11, 0, 0.42],
  [RUN_R, 62, 11, 0.02, 0.36],
  [[[TX, 10], [TX + 10, -170], [TX + 100, -330], [TX + 78, -630]], 84, 11, 0.02, 0.3],
  [[[TX - 50, 14], [TX - 90, -130], [TX - 270, -110], [1672, -290]], 50, 10, 0.05, 0.24],
  [[[TX + 50, 14], [TX + 90, -130], [TX + 330, -90], [2408, -290]], 50, 10, 0.05, 0.26],
  [from(RUN_L, 0.36, [1430, -190], [1330, -330], [1306, -630]), 12, 9, 0.17, 0.24],
  [from(RUN_L, 0.52, [1060, -120], [960, -150], [940, -290]), 11, 9, 0.22, 0.2],
  [from(RUN_L, 0.72, [660, -180], [580, -340], [574, -630]), 11, 9, 0.29, 0.24],
  // fine side roots
  [from(RUN_L, 0.44, [1290, -140], [1200, -200], [1120, -330]), 8, 4, 0.24, 0.24],
  [from(RUN_L, 0.84, [420, -200], [400, -270], [390, -400]), 7, 4, 0.36, 0.2],
  [from(RUN_R, 0.62, [2570, -260], [2570, -340], [2590, -430]), 8, 4, 0.24, 0.24],
  [[[TX + 48, -260], [TX - 20, -330], [TX - 60, -370], [TX - 110, -470]], 8, 4, 0.18, 0.24],
  [[[TX + 58, -300], [TX + 150, -340], [TX + 200, -390], [TX + 240, -480]], 8, 4, 0.2, 0.24],
];
const FRUIT_R = 158;
// [symbol, x, y, symbol size, ripe]
const FRUITS = [
  ["cricket", 205, -372, 0.56, 0.42],
  ["basketball", 574, -732, 0.72, 0.52],
  ["tennis", 940, -392, 0.6, 0.42],
  ["run-fast", 1306, -732, 0.6, 0.42],
  ["rugby", 1668, -392, 0.68, 0.3],
  ["basketball-hoop-outline", 2040, -732, 0.62, 0.34],
  ["volleyball", 2412, -392, 0.72, 0.32],
  ["boxing-glove", 2745, -732, 0.58, 0.4],
];
const T_ROOT = T_LAND + 0.06;
function fruit(gold, mark, name, x, y, r, size, grow, sway) {
  if (grow <= 0.02) return;
  gold.ellipse(x, y, r * grow, r * grow, 0, 44);
  const k = (r * 2 * size * grow) / 1000;
  const c = cos(sway);
  const s = sin(sway);
  mark.outline(SPORTS[name], (px, py) => [x + (px * c - py * s) * k, y + (px * s + py * c) * k]);
}
function roots(ink, gold, mark, t) {
  for (const [c, w0, w1, wait, takes] of STRANDS)
    strand(ink, c, w0, w1, inOut(seg(t, T_ROOT + wait, T_ROOT + wait + takes)));
  FRUITS.forEach(([name, x, y, size, ripe], i) => {
    const t0 = T_ROOT + ripe;
    const u = t - t0;
    const sway = 0.5 * ring(t, t0, 1.3, 4) + 0.05 * sin(u * 2.6 + i) * clamp(u);
    fruit(gold, mark, name, x, y, FRUIT_R, size, pop(t, t0, 2, 6.5), sway);
  });
}
function smallText(ink, text, cx, y, size, track, t, t0, gap = 0.012) {
  const set = GLYPHS.small;
  const k = size / 1000;
  const total = [...text].reduce((s, ch) => s + set[ch].a * k + track, -track);
  let x = cx - total / 2;
  [...text].forEach((ch, i) => {
    const g = set[ch];
    const p = seg(t, t0 + i * gap, t0 + i * gap + 0.28);
    if (p > 0) {
      const e = back(p, 1.6);
      const ox = x;
      ink.outline(g.c, (px, py) => [ox + px * k, y + py * k * e - 60 * (1 - out3(p))]);
    }
    x += g.a * k + track;
  });
}

// ---------------------------------------------------------------- camera
// [time, centre x, centre y, visible width]
const FOOTBALL_SHOTS = [
  [0, -640, TOP + 560, 2350],
  [0.55, -420, TOP + 520, 2250],
  [T_GO, -260, TOP + 480, 1980],
  [1.25, 800, TOP + 480, 2900],
  [1.65, 1430, TOP + 620, 3500],
  [T_LAUNCH, 1640, TOP + 760, 3750],
  [T_MEET, 1560, TOP + 1400, 3750],
  [T_SLAM, 1430, TOP + 180, 3500],
  [T_LAND, 1500, 640, 3180],
  [3.5, 1480, 360, 3200],
  [4.05, WORD_W / 2, 185, 3330],
  [9, WORD_W / 2, 185, 3330],
];
function camera(t, SHOTS = FOOTBALL_SHOTS) {
  let i = 0;
  while (i < SHOTS.length - 2 && t >= SHOTS[i + 1][0]) i++;
  const a = SHOTS[i];
  const b = SHOTS[i + 1];
  // smooth through the points (Catmull-Rom style)
  const p = SHOTS[max(0, i - 1)];
  const n = SHOTS[min(SHOTS.length - 1, i + 2)];
  const h = b[0] - a[0];
  const u = seg(t, a[0], b[0]);
  const val = (c) => {
    const m0 = i === 0 ? 0 : ((b[c] - p[c]) / (b[0] - p[0])) * h * 0.8;
    const m1 = i >= SHOTS.length - 3 ? 0 : ((n[c] - a[c]) / (n[0] - a[0])) * h * 0.8;
    const u2 = u * u;
    const u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b[c] + (u3 - u2) * m1;
  };
  const shake = 70 * ring(t, T_SLAM, 9, 13) + 120 * ring(t, T_LAND, 9, 10) + (SHOTS === FOOTBALL_SHOTS ? 40 * ring(t, T_KICK, 10, 16) : 0);
  return { x: val(1) + shake * 0.35, y: val(2) + shake, w: val(3) };
}
function lens(x, y, w, vw, vh) {
  const s = min(vw / w, vh / (w * 0.92));
  return { s, ox: vw / 2 - x * s, oy: vh / 2 + y * s };
}

// ---------------------------------------------------------------- Layback
// Plain heavy letters, so it always reads "Layback". A ball hops along the
// word and drops into the L; it is a head, the body unrolls, and the L leans
// back under him like a deckchair.
const LB = { h: 830, w: 200, foot: 160, leg: 770, tilt: 12, gap: 26 };
const LB_WORD = [..."ayback"].reduce((x, ch) => x + GLYPHS.big[ch].a - 14, LB.leg + LB.gap);
export function laybackLayers(t, vw, vh, ink = "#FFFFFF", head = LB_SKY, small = LB_SOFT) {
  const u = t - LAYBACK_START;
  const view = lens((LB_WORD - 40) / 2, 380, LB_WORD * 1.2, vw, vh);
  const body = pen(view);
  const face = pen(view);
  const soft = pen(view);
  const SIT = 1.0; // he drops into the L
  const lean = u < SIT ? 0 : pop(u, SIT, 1.35, 4.6);
  const rest = sin((u - 1.8) * 2) * seg(u, 1.8, 2.3);
  const jolt = u < SIT ? 0 : exp(-7 * (u - SIT)) * sin(24 * (u - SIT));
  const slope = Math.tan(rad(LB.tilt * lean + 0.7 * rest));
  const grow = pop(u, 0.02, 2.1, 7.5);
  // L: the back leans, the seat stays flat
  if (u > 0.02) {
    const hh = LB.h * grow;
    const ll = mix(LB.w, LB.leg, clamp(pop(u, 0.1, 2, 7), 0, 1.12));
    body.poly([[0, 0], [-slope * hh, hh], [LB.w - slope * hh, hh], [LB.w - slope * LB.foot, LB.foot], [ll, LB.foot - 40 * jolt], [ll, -40 * jolt]]);
  }
  let x = LB.leg + LB.gap;
  const tops = [];
  [..."ayback"].forEach((ch, i) => {
    const g = GLYPHS.big[ch];
    const born = 0.08 + i * 0.05;
    const cx = x + g.a / 2;
    tops.push([cx, "bk".includes(ch) ? 780 : XH]);
    if (u > born) {
      const s = pop(u, born, 2.2, 8);
      const hop = HOPS.find((q) => q[1] === i);
      const v = hop ? u - hop[0] : -1;
      const press = v > 0 ? 0.2 * exp(-8 * v) * cos(15 * v) : 0;
      const nudge = u > SIT ? 46 * exp(-6 * (u - SIT)) * sin(16 * (u - SIT) - i * 0.5) : 0;
      const sx = (2 - clamp(s, 0.6, 1.3)) * (1 + press * 0.5);
      body.outline(g.c, (px, py) => [cx + (px - g.a / 2) * sx + nudge, py * s * (1 - press)]);
    }
    x += g.a - 14;
  });
  // the head: in from the right, over the letters, into the seat
  const r = 112;
  const back0 = (y) => LB.w - slope * y; // front of the backrest at height y
  const seat = [back0(690) + r + 22, 678 + 8 * rest];
  const path = [[0.3, LB_WORD + 700, 1500], ...HOPS.map(([at, i]) => [at, tops[i][0], tops[i][1] + r]), [SIT, back0(330) + r + 12, 330 + r * 0.2]];
  let p = seat;
  let sq = 0;
  if (u < SIT) {
    let i = 0;
    while (i < path.length - 2 && u >= path[i + 1][0]) i++;
    p = arc(u, path[i], path[i + 1], i ? 250 : 40);
    if (i) sq = 0.3 * exp(-14 * (u - path[i][0]));
  } else {
    const k = clamp(pop(u, SIT + 0.02, 1.5, 6), 0, 1.15);
    p = [mix(path[path.length - 1][1], seat[0], k), mix(path[path.length - 1][2], seat[1], k)];
  }
  const un = u < SIT ? 0 : clamp(pop(u, SIT + 0.04, 1.4, 6), 0, 1.1);
  if (un > 0.03) {
    // one smooth curve: back against the rest, feet out along the seat
    const y0 = LB.foot + 98;
    const curve = [
      [back0(470) + 100, 452],
      [back0(200) + 88, y0 - 40],
      [back0(200) + 200, y0 - 18],
      [back0(200) + 452, y0 + 62 + 12 * rest],
    ];
    const N = 16;
    for (let n = 0; n < N; n++) {
      const p0 = bez(curve, (n / N) * min(1, un));
      const p1 = bez(curve, ((n + 1) / N) * min(1, un));
      face.limb(p0[0], p0[1], mix(84, 58, (n / N) ** 1.4), p1[0], p1[1], mix(84, 58, ((n + 1) / N) ** 1.4));
    }
  }
  if (u > 0.3) face.ellipse(p[0], p[1], r * (1 + sq * 0.7), r * (1 - sq));
  smallText(soft, "made by", (LB_WORD - 40) / 2, 1180, 300, 22, u, 1.25, 0.03);
  return [
    { d: soft.d, fill: small },
    { d: body.d, fill: ink },
    { d: face.d, fill: head },
  ];
}
// ---------------------------------------------------------------- Alone
// "Made by", a ring with seven white dots and one gold one, and the word: the
// same ending as the other Layback apps.
const AL_NAVY = "#121829";
const AL_GOLD = "#F39C12";
const AL_WIDE = [..."alone"].reduce((x, ch) => x + GLYPHS.big[ch].a, 0);
export function aloneLayers(t, vw, vh) {
  const u = t - ALONE_START;
  const view = lens(0, 0, 3300, vw, vh);
  const white = pen(view);
  const gold = pen(view);
  const hole = pen(view);
  const soft = pen(view);
  const ringIn = clamp(pop(u, 0.12, 1.9, 7), 0, 1.2);
  if (ringIn > 0.01) {
    white.ellipse(0, 330, 118 * ringIn, 118 * ringIn);
    hole.ellipse(0, 330, 72 * ringIn, 72 * ringIn);
  }
  // the gold one goes round once and stops at the top
  const go = inOut(seg(u, 0.55, 1.35));
  for (let i = 0; i < 8; i++) {
    const a = rad(90 - i * 45);
    const p = clamp(pop(u, 0.2 + i * 0.035, 2.2, 8), 0, 1.3);
    if (p < 0.02) continue;
    if (i === 0) {
      const g = rad(90 - 360 * go);
      gold.ellipse(cos(g) * 345 * p, 330 + sin(g) * 345 * p, 66, 66);
    } else white.ellipse(cos(a) * 345 * p, 330 + sin(a) * 345 * p, 36, 36);
  }
  const k = 0.44;
  let x = (-AL_WIDE * k) / 2;
  [..."alone"].forEach((ch, i) => {
    const g = GLYPHS.big[ch];
    const p = clamp(pop(u, 0.5 + i * 0.05, 2, 8), 0, 1.2);
    const ox = x;
    if (p > 0.01) (i < 2 ? white : gold).outline(g.c, (px, py) => [ox + px * k, -620 + py * k * p]);
    x += g.a * k;
  });
  smallText(soft, "made by", 0, 960, 230, 24, u, 0.05, 0.03);
  return [
    { d: soft.d, fill: "#B8BFCE" },
    { d: white.d, fill: "#FFFFFF" },
    { d: hole.d, fill: AL_NAVY },
    { d: gold.d, fill: AL_GOLD },
  ];
}
// [when, which letter of "ayback"]
const HOPS = [[0.48, 5], [0.68, 2], [0.86, 0]];

// ---------------------------------------------------------------- small loader
// The same ball or punch for waiting inside the app. Loops for ever.
export function loaderLayers(sport, t, size, ink = INK) {
  const view = { s: size / 1000, ox: size / 2, oy: size * 0.93 };
  const dark = pen(view);
  const gold = pen(view);
  const mark = pen(view);
  if (sport === "boxing") {
    // a glove jabs the bag
    const k = (t * 1.7) % 1;
    const jab = k < 0.18 ? in2(k / 0.18) : 1 - out3(seg(k, 0.18, 0.7));
    const u = k - 0.16;
    const swing = u > 0 ? 0.42 * exp(-3.2 * u) * sin(9 * u) : 0.42 * exp(-3.2 * (u + 1)) * sin(9 * (u + 1));
    const top = [250, 900];
    const end = [top[0] + sin(swing) * 400, top[1] - cos(swing) * 400];
    dark.limb(top[0], top[1], 14, end[0], end[1], 14);
    const low = [end[0] + sin(swing) * 210, end[1] - cos(swing) * 210];
    dark.limb(end[0], end[1], 118, low[0], low[1], 118);
    const gx = -300 + 285 * jab;
    dark.limb(-620, 380, 58, gx - 60, 400, 58);
    gold.ellipse(gx + 50, 400, 150 * (1 - 0.12 * jab), 132);
    gold.limb(gx + 6, 490, 52, gx + 74, 520, 48);
    mark.limb(gx - 82, 330, 17, gx - 82, 470, 17);
    if (k > 0.16 && k < 0.34) spikes(dark, t, t - (k - 0.16), 150, 420, 60, 210, 9, 0.2);
  } else if (sport === "swimming") {
    const far = { s: size / 1500, ox: size * 0.42, oy: size * 0.62 };
    const w = pen(far);
    const body = pen(far);
    const turn = t * 6.5;
    const pose = { ...FLAT, head: 6 * sin(turn), a1: 180 - ((turn * 57.3) % 360), b1: 180 - ((turn * 57.3 + 180) % 360), l1: 16 * sin(t * 26), l2: 20 * sin(t * 26 - 0.8), r1: -16 * sin(t * 26), r2: -20 * sin(t * 26 - 0.8) };
    pose.a2 = pose.a1 + 26;
    pose.b2 = pose.b1 + 26;
    drawPlayer(body, pose, { x: -60, y: -270 + 16 * sin(t * 6), rot: 84 });
    const top = [];
    for (let x = -1000; x <= 1400; x += 60) top.push([x, 40 + 34 * sin(x / 130 + t * 6)]);
    w.poly([...top, [1400, -900], [-1000, -900]]);
    return [{ d: w.d, fill: "#BFDDF6" }, { d: body.d, fill: ink }];
  } else if (sport === "fitness") {
    const near = { s: size / 1350, ox: size / 2, oy: size * 0.95 };
    const [k0, g0, m0] = [pen(near), pen(near), pen(near)];
    const k = 0.5 - 0.5 * cos(t * 4.2);
    const half = { ...POSE.squat, split: 40, l1: -46, l2: 10, r1: 46, r2: -10, hip: 250 };
    const y = mix(560, 940, k);
    const m = { x: 0, y: 50, arm: mix(1, 1.72, k), pose: blend(half, { ...half, l1: -16, l2: -8, r1: 16, r2: 8, hip: 298 }, k) };
    const held = reachTo(reachTo(m, 0, -200, y, -1), 1, 200, y, 1);
    drawPlayer(k0, held.pose, held);
    k0.limb(-560, y, 17, 560, y, 17);
    for (const x of [-470, 470]) drawSport("plate", g0, m0, x, y, 198, 0, 0.2, 1);
    return [{ d: g0.d, fill: GOLD }, { d: m0.d, fill: INK }, { d: k0.d, fill: ink }];
  } else if (sport === "athletics") {
    const p = runPose(t * 13);
    drawPlayer(dark, p, { x: -20, y: 40 + 36 * abs(sin(t * 13)) });
    for (let i = 0; i < 3; i++) {
      const k = (t * 1.6 + i / 3) % 1;
      gold.limb(-300 - 190 * k, 250 + i * 190, 15 * (1 - k), -390 - 190 * k, 250 + i * 190, 15 * (1 - k));
    }
  } else {
    // bounce, squash, spin
    const k = (t * 1.45) % 1;
    const lift = 4 * k * (1 - k);
    const squash = k < 0.1 ? 1 - k / 0.1 : k > 0.93 ? (k - 0.93) / 0.07 : 0;
    const shape = SHAPES[sport] || "football";
    const r = 225 * ballSize(shape);
    const kit = { tennis: ["racket", 225, 0.5], cricket: ["bat", 235, 0.75], hockey: ["stick", 300, 0.9], padel: ["paddle", 225, 0.5] }[sport === "padel" ? sport : shape];
    let floor = 0;
    if (kit) {
      // a small ball is kept up on its own racket, bat or stick, so its size reads
      const [tool, middle, flat] = kit;
      const big = tool === "stick" ? 1.45 : 1.9;
      const nudge = 34 * (1 - lift) ** 3;
      floor = (tool === "racket" || tool === "paddle" ? 150 : tool === "bat" ? 205 : 270) + nudge;
      drawTool(tool, dark, gold, { hands: [null, [0, 0, 82]], fn: (u, v) => [(u - middle) * big + (tool === "stick" ? 0 : 60), 150 + nudge + v * big * flat] });
    } else dark.ellipse(0, -14, 190 * (1 - 0.55 * lift), 20 * (1 - 0.4 * lift));
    drawSport(shape, gold, mark, 0, floor + r * (1 - 0.22 * squash) + 440 * lift, r, -t * 3.4, 1 + 0.18 * squash, 1 - 0.22 * squash, t);
  }
  return [
    { d: dark.d, fill: ink },
    { d: gold.d, fill: GOLD },
    { d: mark.d, fill: INK },
  ];
}

// The app icon and header mark: the player is the trunk, arms are branches,
// the sports are the crown, and slim roots hold it up.
const CROWN = [
  ["tennis", 172, 0.62],
  ["basketball", 131, 0.76],
  ["soccer", 90, 0.8],
  ["volleyball", 49, 0.76],
  ["rugby", 8, 0.72],
];
export function markLayers(vw, vh, ink = PAPER, cut = INK) {
  const view = lens(TX, 500, 2060, vw, vh);
  const body = pen(view);
  const gold = pen(view);
  const patch = pen(view);
  drawPlayer(body, { ...POSE.tee, a1: -112, a2: -138, b1: 112, b2: 138 }, { x: TX, y: 0 });
  for (const [x, y, w] of [[0, -400, 70], [-270, -330, 44], [270, -330, 44], [-500, -150, 44], [500, -150, 44]]) {
    const side = Math.sign(x);
    const c = [[TX + side * 20, 40], [TX + side * 40, -110], [TX + x * 0.75, y * 0.35], [TX + x, y]];
    strand(body, c, w, 20, 1);
    body.ellipse(TX + x, y, 20, 20);
  }
  for (const [name, deg, size] of CROWN)
    fruit(gold, patch, name, TX + 540 * cos(rad(deg)), 700 + 540 * sin(rad(deg)), 172, size, 1, 0);
  return [
    { d: body.d, fill: ink },
    { d: gold.d, fill: GOLD },
    { d: patch.d, fill: cut },
  ];
}

// ---------------------------------------------------------------- the scenes
// Football is the story above. Every other sport has its own: what the person
// does, how the ball (or watch, plate, ring) travels, and the kit around it.
// All of them end the same way: the ball drops in as the o at T_SLAM, and the
// person lands as the t at T_LAND.
const T_FALL = 2.9;
const GAP = 1757; // between "gra" and "ss": the way down
const G = TOP; // the ground
const ROOF = TOP + XH; // the tops of the letters
const READY = { lean: 8, head: 0, a1: 34, a2: 92, b1: 20, b2: 84, l1: 24, l2: -14, r1: -20, r2: -36, split: 18, foot: 1, hip: 276, tee: 0 };
const REACH = { ...READY, lean: 2, a1: 168, a2: 176, b1: 172, b2: 180, l1: 6, l2: 0, r1: -8, r2: -14, hip: 300 };
const CHEER = { ...READY, lean: 0, head: 0, a1: 116, a2: 158, b1: -116, b2: -158, l1: 14, l2: 4, r1: -14, r2: -10, hip: 298 };
const FLAT = { lean: 0, head: 0, a1: 178, a2: 180, b1: 174, b2: 178, l1: 2, l2: -2, r1: -2, r2: -6, split: 14, foot: 0.6, hip: 300, tee: 0 };

// where a hand is, and how to put a hand somewhere
function shoulder(m) {
  const p = m.pose;
  return [m.x + sin(rad(p.lean)) * TORSO * 0.92, m.y + p.hip + cos(rad(p.lean)) * TORSO * 0.92];
}
function handOf(m, i = 1) {
  const p = m.pose;
  const s0 = shoulder(m);
  const [a, b] = i ? [p.b1, p.b2] : [p.a1, p.a2];
  return [s0[0] + (sin(rad(a)) + sin(rad(b))) * ARM, s0[1] - (cos(rad(a)) + cos(rad(b))) * ARM];
}
function reachTo(m, i, x, y, elbow = 1) {
  const s0 = shoulder(m);
  const dx = x - s0[0];
  const dy = y - s0[1];
  const long = ARM * (m.arm || 1);
  const len = min(long * 2 - 3, hypot(dx, dy));
  const to = (Math.atan2(dx, -dy) * 180) / PI;
  const off = (Math.acos(len / (2 * long)) * 180) / PI;
  const pose = { ...m.pose };
  pose[i ? "b1" : "a1"] = to - off * elbow;
  pose[i ? "b2" : "a2"] = to + off * elbow;
  return { ...m, pose };
}
// keyframes: [time, value or pose]; eased between
function keys(t, list, ease = inOut) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++)
    if (t < list[i][0]) {
      const k = ease(seg(t, list[i - 1][0], list[i][0]));
      const a = list[i - 1][1];
      const b = list[i][1];
      return typeof a === "number" ? mix(a, b, k) : blend(a, b, k);
    }
  return list[list.length - 1][1];
}
// ball path: [time, x, y, height of the arc that arrives here]
function flight(t, list) {
  if (t <= list[0][0]) return [list[0][1], list[0][2]];
  for (let i = 1; i < list.length; i++) if (t < list[i][0]) return arc(t, list[i - 1], list[i], list[i][3] || 0);
  const z = list[list.length - 1];
  return [z[1], z[2]];
}
const dropIn = (t, t0, x, y) => {
  const k = seg(t, t0, T_SLAM);
  return [mix(x, BALL[0], k * k), mix(y, BALL[1], k ** 1.7)];
};
// one big jump up over the gap, ready to come down as the t
function leapUp(t, t0, x, y, from, spin = -360) {
  const k = seg(t, t0, T_FALL);
  const pose = k < 0.3 ? blend(from, POSE.launch, out3(k / 0.3)) : k < 0.6 ? blend(POSE.launch, POSE.tuck, inOut((k - 0.3) / 0.3)) : blend(POSE.tuck, POSE.fall, inOut((k - 0.6) / 0.4));
  return { x: mix(x, 1900, k), y: mix(y, G + 1150, k) + 520 * 4 * k * (1 - k) * 0.6, pose, rot: spin * inOut(seg(k, 0.2, 0.95)) };
}
const comeDown = (t, m) => {
  const k = seg(t, T_FALL, T_LAND);
  return { x: mix(m.x, TX, out3(k)), y: mix(m.y, 0, k ** 1.7), pose: blend(m.pose, POSE.fall, out3(clamp(k * 2.4))), sy: 1 + 0.16 * k, sx: 1 - 0.08 * k };
};
const runner = (x, y, phase, power = 1) => ({ x, y, pose: runPose(phase, power) });
// a post with a base, seen from the side
const post = (to, x, h, w, grow) => {
  if (grow <= 0) return;
  to.limb(x, G + 10, w, x, G + h * grow, w);
};
function hoop(p, t, t0, x, y, board) {
  const g = pop(t, t0, 1.9, 7);
  const gone = in2(seg(t, T_SLAM, T_SLAM + 0.25));
  const top = mix(G - 400, y, g) - gone * 2600;
  if (g <= 0 || gone >= 1) return;
  const shake = 30 * ring(t, 2.36, 5, 7);
  p.ink.limb(x + 330, top - 1500, 26, x + 330, top + (board ? 60 : 0), 26);
  if (board) {
    p.ink.limb(x + 262, top - 60, 20, x + 262, top + 470, 20);
    p.ink.limb(x + 330, top + 60, 18, x + 262, top + 200, 18);
  }
  p.ink.limb(x + (board ? 262 : 330), top, 20, x + 215, top + shake, 20);
  p.over.limb(x - 215, top + shake, 24, x + 215, top + shake, 24);
  for (let i = 0; i < 6; i++) {
    const u = -200 + i * 80;
    p.over.limb(x + u, top + shake, 7, x + (u + (i % 2 ? -60 : 60)) * 0.72, top - 230 + shake, 7);
    p.over.limb(x + u, top + shake, 7, x + (u + (i % 2 ? 60 : -60)) * 0.72, top - 230 + shake, 7);
  }
}

const ENDING = [[T_LAND, 1500, 640, 3180], [3.5, 1480, 360, 3200], [4.05, WORD_W / 2, 185, 3330], [9, WORD_W / 2, 185, 3330]];
const SCENES = {
  // dribble in, along the letters, and dunk
  basketball: {
    shape: "basketball",
    born: [0.84, 0.98, 1.12, 1.4, 1.54],
    through: true,
    flash: 2.36,
    shots: [[0, -900, G + 560, 2300], [0.7, -200, G + 600, 2500], [1.3, 800, G + 820, 3400], [1.8, 1350, G + 1150, 3800], [2.36, 1600, G + 1250, 3500], [T_SLAM, 1430, G + 180, 3600]],
    man(t) {
      if (t < 1.72) {
        const x = keys(t, [[0, -1900], [0.86, -250], [1.72, 1150]], (k) => k);
        const y = t < 0.86 ? G : t < 1.08 ? mix(G, ROOF, out3(seg(t, 0.86, 1.08))) + 160 * sin(PI * seg(t, 0.86, 1.08)) : ROOF;
        const m = runner(x, y, t * 19, 0.9);
        const b = this.ball(t);
        return reachTo(m, 1, b[0] - 20, b[1] + r0 + 34, -1);
      }
      const k = seg(t, 1.72, 2.36);
      const arms = { ...REACH, lean: 14, a1: 60, a2: 100, l1: 70, l2: -40, r1: -30, r2: -90 };
      if (t < 2.36) {
        const m = { x: mix(1150, GAP - 330, k), y: mix(ROOF, G + 1330, out3(k)), pose: blend(runPose(1.72 * 19, 0.9), arms, out3(clamp(k * 2))) };
        const b = this.ball(t);
        return reachTo(m, 1, b[0] - 60, b[1] + 60, -1);
      }
      // hangs on the rim for a moment
      const s0 = 24 * sin((t - 2.36) * 13);
      return reachTo({ x: GAP - 250 + s0, y: G + 1180, pose: { ...arms, lean: 6, l1: 30 + s0, l2: -20, r1: 6 + s0, r2: -46 } }, 1, GAP - 190, G + 1790, -1);
    },
    ball(t) {
      if (t < 1.72) {
        const x = keys(t, [[0, -1900], [0.86, -250], [1.72, 1150]], (k) => k) + 215;
        const floor = t < 0.95 ? G : ROOF;
        const k = (t % 0.285) / 0.285;
        return [x, floor + r0 + 300 * abs(cos(PI * k)) ** 0.8];
      }
      if (t < 2.36) {
        const k = seg(t, 1.72, 2.36);
        return [mix(1365, GAP, k), mix(ROOF + r0 + 200, G + 2010, out3(clamp(k * 1.15))) - 130 * in2(seg(k, 0.85, 1))];
      }
      return dropIn(t, 2.36, GAP, G + 1880);
    },
    kit(t, p) {
      hoop(p, t, 1.2, GAP, G + 1780, true);
      for (let n = 0; n < 6; n++) dust(p.fx, t, 0.1425 + n * 0.285, this.ball(0.1425 + n * 0.285)[0], n * 0.285 + 0.1425 < 0.95 ? G : ROOF, 150, 0.45);
      spikes(p.fx, t, 2.36, GAP, G + 1780, 260, 620, 16, 0.36);
    },
  },

  // no running with the ball: catch, aim, throw. Round the ring... and in.
  netball: {
    shape: "netball",
    born: [1.06, 1.2, 1.34, 1.5, 1.64],
    through: true,
    shots: [[0, -420, G + 620, 2100], [0.8, -350, G + 680, 2000], [1.35, 900, G + 1000, 3700], [2.0, 1300, G + 1080, 3700], [2.4, 1500, G + 1150, 3400], [T_SLAM, 1430, G + 180, 3600]],
    man(t) {
      if (t > 2.3) return leapUp(t, 2.3, -450, G, CHEER);
      const pose = keys(t, [[0, READY], [0.3, { ...READY, lean: 2 }], [0.42, { ...READY, lean: -6, hip: 262 }], [0.78, { ...REACH, hip: 236, l1: 48, l2: -30, r1: 40, r2: -46, lean: 0 }], [0.95, { ...REACH, lean: 8, a1: 150, a2: 158, b1: 154, b2: 162, hip: 322 }], [1.3, { ...REACH, a1: 140, a2: 120, b1: 144, b2: 124 }], [1.95, { ...READY, hip: 262, lean: 14 }], [2.12, READY], [2.3, CHEER]]);
      let m = { x: -450, y: G + (t > 0.85 && t < 1.2 ? 110 * sin(PI * seg(t, 0.85, 1.2)) : 0), pose };
      if (t > 0.22 && t < 0.95) {
        const b = this.ball(t);
        m = reachTo(reachTo(m, 0, b[0] - 120, b[1] - 60, -1), 1, b[0] + 60, b[1] - 130, -1);
      }
      return m;
    },
    ball(t) {
      if (t < 0.36) return arc(t, [0, -1750, G + 900], [0.36, -170, G + 480], 260);
      if (t < 0.95) return [keys(t, [[0.36, -170], [0.6, -200], [0.78, -430], [0.95, -300]]), G + keys(t, [[0.36, 480], [0.6, 560], [0.78, 830], [0.95, 1010]])];
      if (t < 1.78) return arc(t, [0.95, -300, G + 1010], [1.78, GAP + 190, G + 1760 + r0], 780);
      if (t < 2.3) {
        // runs round the rim, slower and slower
        const k = seg(t, 1.78, 2.3);
        return [GAP + 190 * cos(k * 3 * PI) * (1 - k * 0.8), G + 1760 + r0 + 70 * abs(sin(k * 3 * PI)) * (1 - k)];
      }
      return dropIn(t, 2.3, GAP, G + 1760 + r0);
    },
    kit(t, p) {
      hoop(p, t, 0.75, GAP, G + 1760, false);
      spikes(p.fx, t, 0.36, -170, G + 480, 190, 260, 10, 0.24);
      spikes(p.fx, t, 2.36, GAP, G + 1700, 240, 560, 14, 0.36);
    },
  },

  // three touches: dig, set, spike
  volleyball: {
    shape: "volleyball",
    born: [0.62, 0.74, 0.86, 1.36, 1.48],
    through: true,
    flash: 2.42,
    shots: [[0, -500, G + 640, 2300], [0.5, -350, G + 700, 2300], [1.1, 600, G + 1150, 3400], [1.7, 1100, G + 1200, 3600], [2.42, 1500, G + 1300, 3500], [T_SLAM, 1430, G + 180, 3600]],
    man(t) {
      const dig = { ...READY, lean: 24, head: -18, a1: 52, a2: 58, b1: 56, b2: 62, l1: 62, l2: -30, r1: -10, r2: -66, hip: 214 };
      const set = { ...REACH, a1: 140, a2: 172, b1: 148, b2: 178, hip: 306, lean: -4 };
      if (t < 0.7) return { x: keys(t, [[0, -900], [0.3, -470], [0.7, -430]]), y: G, pose: keys(t, [[0, runPose(1)], [0.3, dig], [0.4, dig], [0.48, { ...dig, a1: 78, a2: 84, b1: 82, b2: 88, hip: 280 }], [0.7, READY]]) };
      if (t < 1.4) {
        const x = keys(t, [[0.7, -430], [1.18, 620], [1.4, 640]], (k) => k);
        const y = t < 0.9 ? G : mix(G, ROOF, out3(seg(t, 0.9, 1.06))) + 140 * sin(PI * seg(t, 0.9, 1.06));
        return { x, y, pose: t < 1.12 ? runPose(t * 20) : keys(t, [[1.12, { ...set, hip: 256 }], [1.24, set], [1.3, { ...set, hip: 322 }], [1.4, READY]]) };
      }
      if (t < 1.9) return { x: mix(640, 1180, seg(t, 1.4, 1.9)), y: ROOF, pose: t < 1.8 ? runPose(t * 20) : blend(runPose(36), POSE.crouch, seg(t, 1.8, 1.9)) };
      const k = seg(t, 1.9, 2.42);
      const wind = { ...POSE.raise, lean: -20, l1: -30, l2: -100, r1: -20, r2: -110, b1: -150, b2: -110 };
      const hit = { ...POSE.smash, b1: 116, b2: 96, a1: 20, a2: 40, lean: 22 };
      return { x: mix(1180, GAP - 330, k) + 60 * seg(t, 2.42, T_FALL), y: mix(ROOF, G + 1290, out3(k)) - 160 * in2(seg(t, 2.42, T_FALL)), pose: t < 2.3 ? blend(POSE.launch, wind, out3(clamp(k * 1.8))) : keys(t, [[2.3, wind], [2.42, hit], [T_FALL, { ...hit, b1: 30, b2: 20 }]], in2) };
    },
    ball(t) {
      if (t < 2.42) return flight(t, [[0, -1500, G + 1500], [0.42, -210, G + 480, 120], [1.24, 740, ROOF + 840, 760], [2.42, GAP - 40, G + 1990, 560]]);
      return dropIn(t, 2.42, GAP - 40, G + 1990);
    },
    kit(t, p) {
      const g = pop(t, 0.9, 1.9, 7);
      const sink = in2(seg(t, T_SLAM, T_SLAM + 0.25)) * 2600;
      if (g > 0 && sink < 2600) {
        const top = mix(G - 400, G + 1560, g) - sink;
        p.over.limb(GAP + 150, top - 1700, 22, GAP + 150, top, 22);
        p.over.limb(GAP + 150, top - 520, 40, GAP + 150, top - 40, 40);
      }
      spikes(p.fx, t, 0.42, -210, G + 480, 190, 300, 10, 0.26);
      spikes(p.fx, t, 1.24, 740, ROOF + 840, 190, 300, 10, 0.26);
      spikes(p.fx, t, 2.42, GAP - 40, G + 1990, 230, 640, 16, 0.36);
    },
  },

  // toss, serve, a rally over the net, then the ball sits on the net cord...
  tennis: {
    shape: "tennis",
    tool: "racket",
    born: [0.86, 0.94, 1.02, 1.12, 1.22],
    through: true,
    flash: 0.74,
    shots: [[0, -560, G + 760, 2300], [0.74, -480, G + 840, 2300], [1.1, 1000, G + 760, 3900], [1.9, 1000, G + 820, 3900], [2.4, 1500, G + 820, 2900], [T_SLAM, 1430, G + 180, 3600]],
    man(t) {
      if (t > 2.32) return leapUp(t, 2.32, -560, G, CHEER);
      const toss = { ...READY, lean: -14, a1: 164, a2: 170, b1: -96, b2: -150, l1: 26, l2: 4, r1: -14, r2: -34, hip: 284 };
      const hit = { ...REACH, lean: 14, a1: 20, a2: 60, b1: 164, b2: 168, l1: 10, l2: 4, r1: -34, r2: -60, hip: 306 };
      const backswing = { ...POSE.swingBack, b1: -80, b2: -96, lean: 4 };
      const drive = { ...POSE.forehand, b1: 84, b2: 92 };
      return { x: keys(t, [[0, -640], [0.9, -560], [1.3, -700], [1.62, -560]]), y: G + (t > 0.6 && t < 0.92 ? 130 * sin(PI * seg(t, 0.6, 0.92)) : 0), pose: keys(t, [[0, { ...READY, a1: 40, a2: 70 }], [0.18, { ...READY, a1: 40, a2: 60, hip: 262 }], [0.44, toss], [0.62, toss], [0.74, hit], [0.9, { ...hit, b1: 40, b2: 10, lean: 30 }], [1.1, READY], [1.42, backswing], [1.52, backswing], [1.64, drive], [1.84, { ...drive, b1: 130, b2: 190 }], [2.05, { ...READY, lean: 18 }], [2.2, { ...READY, lean: 22, hip: 258 }], [2.32, CHEER]]) };
    },
    ball(t) {
      if (t < 0.2) return [-440, G + 400 + 60 * t];
      const path = [[0.2, -440, G + 420], [0.74, -400, G + 1130, 330], [1.02, 2590, ROOF + r0 * SIZES.tennis, 60], [1.2, 3000, ROOF + 520, 60], [1.62, -190, G + 500, 330], [2.0, GAP, ROOF + 420 + r0 * SIZES.tennis, 240]];
      if (t < 2.0) return flight(t, path);
      // wobbles on the tape
      if (t < 2.4) return [GAP + 60 * sin((t - 2) * 16) * (1 - seg(t, 2, 2.4) * 0.6), ROOF + 420 + r0 * SIZES.tennis + 90 * abs(sin(seg(t, 2, 2.2) * PI)) * (t < 2.2 ? 1 : 0)];
      return dropIn(t, 2.4, GAP, ROOF + 420 + r0 * SIZES.tennis);
    },
    kit(t, p) {
      const g = pop(t, 0.8, 1.9, 7);
      const sink = in2(seg(t, T_SLAM - 0.2, T_SLAM + 0.05)) * 2000;
      if (g > 0 && sink < 2000) {
        const top = mix(G - 300, ROOF + 400, g) - sink;
        p.over.limb(GAP, top - 1000, 20, GAP, top, 20);
        p.over.limb(GAP, top - 60, 34, GAP, top - 14, 34);
      }
      spikes(p.fx, t, 0.74, -400, G + 1130, 200, 460, 14, 0.3);
      spikes(p.fx, t, 1.62, -190, G + 500, 200, 400, 12, 0.3);
      dust(p.fx, t, 1.02, 2590, ROOF, 240, 0.8);
    },
  },

  // run in, arm over, bowled him! The stumps fly
  cricket: {
    shape: "cricket",
    born: [0.96, 1.04, 1.12, 1.2, 1.28],
    through: true,
    flash: 1.34,
    shots: [[0, -900, G + 600, 2300], [0.6, -500, G + 680, 2200], [1.05, 1000, G + 760, 3900], [1.6, 1300, G + 900, 4000], [2.4, 1350, G + 1050, 3900], [T_SLAM, 1430, G + 180, 3600]],
    man(t) {
      if (t > 2.24) return leapUp(t, 2.24, 60, ROOF, CHEER);
      if (t < 0.5) return runner(mix(-2100, -760, t / 0.5), G, t * 25);
      if (t < 1.02) {
        // the bowling action: jump, front arm up, straight arm right over
        const k = seg(t, 0.5, 0.94);
        const over = mix(-60, -425, inOut(seg(t, 0.56, 0.98)));
        const legs = keys(t, [[0.5, runPose(12.5)], [0.64, { ...READY, l1: 66, l2: 10, r1: -14, r2: -60 }], [0.8, { ...READY, l1: 34, l2: 14, r1: -30, r2: -40, hip: 292 }], [1.02, { ...READY, l1: 8, l2: 0, r1: -50, r2: -96, hip: 280 }]]);
        return { x: mix(-760, -420, k), y: G + 210 * sin(PI * seg(t, 0.5, 0.78)), pose: { ...legs, lean: mix(-14, 26, inOut(k)), head: 0, a1: mix(170, 10, inOut(seg(t, 0.6, 0.94))), a2: mix(176, -40, inOut(seg(t, 0.6, 0.94))), b1: over, b2: over } };
      }
      // follows through, then runs up the word with his arms out
      const run = runPose(t * 20, 0.9);
      const k = seg(t, 1.02, 2.24);
      const y = t < 1.7 ? G : mix(G, ROOF, out3(seg(t, 1.7, 1.92))) + 130 * sin(PI * seg(t, 1.7, 1.92));
      return { x: mix(-420, 60, k), y, pose: t < 1.4 ? { ...READY, lean: 20 } : { ...run, lean: -4, a1: 100, a2: 116, b1: -100, b2: -116 } };
    },
    ball(t) {
      if (t < 0.84) return handOf(this.man(t), 1);
      return t < 2.42 ? flight(t, [[0.84, ...handOf(this.man(0.84), 1)], [1.1, 1500, ROOF + r0 * SIZES.cricket, 40], [1.34, 2920, ROOF + 300, 90], [2.42, GAP, G + 1760, 760]]) : dropIn(t, 2.42, GAP, G + 1760);
    },
    kit(t, p) {
      const g = pop(t, 0.7, 2, 7);
      if (g <= 0 || t > 2.6) return;
      const u = t - 1.34;
      for (let i = 0; i < 3; i++) {
        const x = 2960 + i * 80;
        const base = G;
        const h = 1000 * g;
        if (u < 0) p.gold.limb(x, base, 22, x, base + h, 22);
        else {
          const px = x + (300 + 380 * i) * u;
          const py = base + 500 + (1700 - 260 * i) * u - 2900 * u * u;
          const a = (3 + i * 2.4) * u * (i % 2 ? -1 : 1);
          p.gold.limb(px - sin(a) * 480, py - cos(a) * 480, 22, px + sin(a) * 480, py + cos(a) * 480, 22);
        }
      }
      for (let i = 0; i < 2; i++) {
        const k = max(0, u);
        const x = 3000 + i * 80 + (i ? 700 : -300) * k;
        const y = G + 1030 * g + 1900 * k - 2900 * k * k;
        p.ink.limb(x - 34 * cos(k * 20), y - 34 * sin(k * 20), 16, x + 34 * cos(k * 20), y + 34 * sin(k * 20), 16);
      }
      dust(p.fx, t, 1.1, 1500, ROOF, 260, 0.9);
      spikes(p.fx, t, 1.34, 2960, ROOF + 300, 220, 700, 18, 0.4);
    },
  },

  // carries it all the way and dives over for the try
  rugby: {
    shape: "rugby",
    born: [0.8, 0.92, 1.06, 1.22, 1.36],
    through: true,
    shots: [[0, -900, G + 560, 2200], [0.7, 0, G + 640, 2500], [1.3, 900, G + 900, 3400], [2.0, 1500, G + 1100, 3700], [2.4, 1650, G + 1000, 3600], [T_SLAM, 1430, G + 180, 3600]],
    man(t) {
      if (t < 1.72) {
        // sidestep, hand-off, up the letters
        const x = keys(t, [[0, -1900], [0.72, -300], [1.72, 1080]], (k) => k);
        const y = t < 0.72 ? G : mix(G, ROOF, out3(seg(t, 0.74, 0.94))) + 170 * sin(PI * seg(t, 0.74, 0.94));
        const m = runner(x, y, t * 21, 1.1);
        const fend = seg(t, 1.0, 1.12) * (1 - seg(t, 1.42, 1.54));
        const pose = blend(m.pose, { ...m.pose, a1: 84, a2: 88, lean: 6 }, fend);
        return { ...m, pose: { ...pose, b1: 28, b2: 118, lean: pose.lean + 8 } };
      }
      // superman dive, ball out in front in both hands
      const k = seg(t, 1.72, T_SLAM);
      const start = { ...FLAT, l1: 30, l2: -40, r1: -30, r2: -80 };
      const rot = mix(20, 152, inOut(seg(k, 0.05, 0.95)));
      const at = [mix(1080, BALL[0] + 60, k) + 520 * sin(PI * k), k < 0.42 ? mix(ROOF, G + 1500, out3(k / 0.42)) : mix(G + 1500, 250, in2((k - 0.42) / 0.58))];
      return t < T_SLAM ? { x: at[0], y: at[1], pose: blend(start, FLAT, clamp(k * 3)), rot } : { x: mix(BALL[0] + 60, TX, seg(t, T_SLAM, T_FALL)), y: 420, pose: FLAT, rot: 152 };
    },
    ball(t) {
      const m = this.man(min(t, T_SLAM));
      if (t < 1.72) {
        const s0 = shoulder(m);
        return [s0[0] + 130, s0[1] - 150];
      }
      const a = rad(m.rot);
      const reach = 760;
      const p = [m.x + sin(a) * reach, m.y + 300 + cos(a) * reach];
      const k = seg(t, 2.45, T_SLAM);
      return [mix(p[0], BALL[0], k), mix(p[1], BALL[1], k)];
    },
    kit(t, p) {
      for (let q = 0.12; q < 0.72; q += 0.15) dust(p.fx, t, q, this.man(q).x - 40, G, 150, 0.5);
      if (t > 1.76 && t < 2.75) {
        const m = this.man(t);
        const a = rad(m.rot);
        for (const d of [-150, 0, 150]) p.fx.limb(m.x - sin(a) * 120 + cos(a) * d, m.y + 300 - cos(a) * 120 - sin(a) * d, 12, m.x - sin(a) * (420 + abs(d)) + cos(a) * d, m.y + 300 - cos(a) * (420 + abs(d)) - sin(a) * d, 2);
      }
    },
  },

  // quick stick, a hard hit along the ground, off the post
  hockey: {
    shape: "hockey",
    tool: "stick",
    born: [1.02, 1.1, 1.18, 1.27, 1.36],
    through: true,
    flash: 0.9,
    shots: [[0, -900, G + 470, 2100], [0.7, -450, G + 520, 2100], [1.15, 1000, G + 640, 3900], [1.6, 1350, G + 760, 4400], [2.3, 1300, G + 1000, 4100], [T_SLAM, 1430, G + 180, 3600]],
    man(t) {
      if (t > 2.26) return leapUp(t, 2.26, -330, G, CHEER);
      const low = (side) => ({ ...runPose(t * 19, 0.7), lean: 34, head: -22, a1: 30, a2: 44, b1: 34 + side * 14, b2: 30 + side * 16, hip: 262 });
      if (t < 0.66) return { x: mix(-2000, -640, t / 0.66), y: G, pose: low(sin(t * 24)) };
      if (t < 1.1) return { x: mix(-640, -560, seg(t, 0.66, 0.9)) - 340 * inOut(seg(t, 0.95, 1.1)), y: G, pose: keys(t, [[0.66, low(0)], [0.78, { ...POSE.swingBack, lean: 20, b1: -70, b2: -100, a1: -40, a2: -80 }], [0.9, { ...POSE.drive, lean: 30, a1: 40, a2: 50 }], [1.1, { ...POSE.drive, b1: 120, b2: 140, a1: 100, a2: 120 }]], in2) };
      // slides in on both knees
      const k = seg(t, 1.5, 2.1);
      const knees = { ...CHEER, lean: -14, l1: 34, l2: -84, r1: 26, r2: -88, hip: 176, split: 20 };
      return { x: mix(-900, -330, inOut(k)), y: G, pose: keys(t, [[1.1, { ...POSE.drive, b1: 120, b2: 140, a1: 100, a2: 120 }], [1.4, READY], [1.62, knees], [2.26, knees]]) };
    },
    ball(t) {
      const y = G + r0 * SIZES.hockey;
      if (t < 0.9) return [mix(-1620, -250, seg(t, 0, 0.72)) + 70 * sin(t * 24) * (1 - seg(t, 0.6, 0.72)), y];
      if (t < 1.46) return [mix(-250, 3040, seg(t, 0.9, 1.46)), y];
      if (t < 2.42) return arc(t, [1.46, 3040, y], [2.42, GAP, G + 1650], 700);
      return dropIn(t, 2.42, GAP, G + 1650);
    },
    kit(t, p) {
      const g = pop(t, 0.86, 2, 7);
      const u = in2(seg(t, 2.5, 2.8)) * 1600;
      if (g > 0 && u < 1600) {
        const q = 26 * ring(t, 1.46, 6, 7);
        p.ink.limb(3230 + q, G - u, 30, 3230 + q, G + 1000 * g - u, 30);
        p.ink.limb(3230 + q, G + 1000 * g - u, 30, 3640, G + 1000 * g - u, 24);
        for (let i = 0; i < 5; i++) p.ink.limb(3230 + q, G + i * 230 * g - u, 6, 3640, G + (i * 230 + 60) * g - u, 6);
        for (let i = 1; i < 4; i++) p.ink.limb(3230 + i * 120, G - u, 6, 3230 + i * 120, G + 1000 * g - u, 6);
      }
      spikes(p.fx, t, 0.9, -230, G + 130, 170, 420, 14, 0.32);
      spikes(p.fx, t, 1.46, 3150, G + 130, 200, 620, 16, 0.38);
      for (let n = 0; n < 7; n++) dust(p.fx, t, 0.94 + n * 0.07, mix(-250, 3040, (0.04 + n * 0.07) / 0.56), G, 130, 0.6);
      dust(p.fx, t, 1.62, -760, G, 420, 1);
      dust(p.fx, t, 1.8, -480, G, 380, 1);
    },
  },

  // on your marks... hurdles... through the tape. The watch stops
  athletics: {
    shape: "watch",
    born: [0.74, 0.9, 1.06, 1.24, 1.4],
    through: true,
    flash: 0.36,
    shots: [[0, -1050, G + 420, 1700], [0.4, -950, G + 460, 1800], [0.9, 400, G + 860, 3400], [1.5, 1700, G + 960, 3700], [2.0, 2200, G + 1000, 3900], [2.5, 1700, G + 1050, 3700], [T_SLAM, 1430, G + 180, 3600]],
    man(t) {
      const set = { ...READY, lean: 74, head: -40, a1: 14, a2: 4, b1: 6, b2: -4, l1: 96, l2: -48, r1: 20, r2: -70, split: 12, hip: 214 };
      if (t < 0.36) return { x: -1250, y: G + 0, pose: { ...set, hip: 214 + 40 * seg(t, 0.12, 0.26), lean: 74 + 6 * seg(t, 0.12, 0.26) } };
      if (t > 2.28) return leapUp(t, 2.28, 3300, G, CHEER, 360);
      const x = keys(t, [[0.36, -1250], [0.62, -520], [1.86, 2980], [2.28, 3300]], (k) => k);
      if (t > 1.86) return { x, y: G, pose: keys(t, [[1.86, { ...runPose(8), lean: -10, a1: 150, a2: 160, b1: -150, b2: -160 }], [2.28, CHEER]]) };
      // clears every letter: one leg out, one tucked
      const hops = [[0.66, 0.92], [0.92, 1.14], [1.14, 1.36], [1.36, 1.58], [1.58, 1.8]];
      const n = hops.findIndex((h) => t >= h[0] && t < h[1]);
      const run = runPose(t * 24, 1.15);
      if (n < 0) return { x, y: G, pose: t < 0.6 ? blend(set, { ...run, lean: 34 }, out3(seg(t, 0.36, 0.5))) : run };
      const k = seg(t, hops[n][0], hops[n][1]);
      const fly = { lean: 32, head: -14, a1: 96, a2: 92, b1: -60, b2: -20, l1: 94, l2: 84, r1: 62, r2: -58, split: 14, foot: 1, hip: 300, tee: 0 };
      const other = { ...fly, l1: 62, l2: -58, r1: 94, r2: 84, a1: -60, a2: -20, b1: 96, b2: 92 };
      const dip0 = n === 0 ? 0 : 480;
      const end = n === hops.length - 1 ? 0 : 480;
      return { x, y: G + mix(dip0, end, k) + 4 * k * (1 - k) * 330, pose: blend(run, n % 2 ? other : fly, sin(PI * clamp(k * 1.1)) ** 0.6) };
    },
    ball(t) {
      const sway = 40 * sin(t * 5);
      if (t < 2.3) return [keys(t, [[0, -700], [0.4, -700], [1.86, 2350], [2.3, GAP]]) + sway, G + keys(t, [[0, 1180], [0.4, 1180], [0.9, 1900], [2.3, 1900]]) + 160 * sin(PI * seg(t, 1.86, 2.04))];
      return dropIn(t, 2.3, GAP, G + 1900);
    },
    rot: () => 0,
    kit(t, p) {
      // starting block, then the tape
      if (t < 0.9) {
        p.gold.poly([[-1600, G], [-1380, G], [-1440, G + 150]].reverse());
        p.gold.poly([[-1470, G], [-1240, G], [-1310, G + 130]].reverse());
      }
      spikes(p.fx, t, 0.36, -700, G + 1180, 230, 380, 14, 0.3);
      dust(p.fx, t, 0.38, -1350, G, 300, 1);
      const g = pop(t, 1.2, 2, 7);
      if (g > 0 && t < 2.7) {
        const sink = in2(seg(t, 2.45, 2.7)) * 1500;
        p.ink.limb(3060, G - sink, 20, 3060, G + 880 * g - sink, 20);
        const u = t - 1.86;
        const wave = (dir) => {
          const N = 10;
          for (let i = 0; i < N; i++) {
            const f = (q) => [3060 + q * 640 * dir * min(1, u * 3) + (dir > 0 ? 260 * u : 0), G + 540 + 90 * sin(q * 7 + t * 16) * q - 700 * u * u * q - sink];
            const a = f(i / N);
            const b = f((i + 1) / N);
            p.gold.limb(a[0], a[1], 24, b[0], b[1], 24);
          }
        };
        if (u < 0) p.gold.limb(3060, G + 540, 24, 3060, G + 640, 24);
        else {
          wave(1);
          wave(-1);
        }
      }
      spikes(p.fx, t, 1.86, 3060, G + 540, 220, 620, 16, 0.36);
      spikes(p.fx, t, 1.9, this.ball(1.9)[0], G + 1900, 220, 340, 12, 0.3);
    },
  },

  // grip, clean, press... and drop it
  fitness: {
    shape: "plate",
    born: [1.12, 1.18, 0.94, 0.98, 1.24],
    through: true,
    shots: [[0, GAP, G + 480, 1900], [0.6, GAP, G + 560, 1900], [1.1, 1650, G + 1000, 3000], [1.6, 1430, G + 1100, 3500], [2.4, 1430, G + 1100, 3600], [T_SLAM, 1430, G + 180, 3600]],
    lift(t) {
      return keys(t, [[0.36, 0], [0.62, 0.5], [0.74, 0.46], [0.88, 1], [1.3, 1], [1.42, 0.5], [1.56, 1], [1.72, 1], [1.84, 0.5], [2.0, 1], [2.36, 1]]);
    },
    floor: (t) => G + XH * pop(t, 0.96, 2.1, 7.5),
    bar(t) {
      const k = this.lift(t);
      const y = this.floor(t) + (k < 0.5 ? mix(212, 560, k / 0.5) : mix(560, 940, (k - 0.5) / 0.5));
      return [GAP + (k > 0.9 ? 9 * sin(t * 90) : 0), y - 26 * abs(sin(PI * clamp(k)))];
    },
    man(t) {
      const down = { ...POSE.squat, hip: 178, lean: 0, split: 40, l1: -78, l2: 30, r1: 78, r2: -30 };
      const stand = { ...down, l1: -16, l2: -8, r1: 16, r2: 8, hip: 298 };
      const half = { ...down, l1: -46, l2: 10, r1: 46, r2: -10, hip: 250 };
      const k = this.lift(t);
      if (t > 2.36) return leapUp(t, 2.36, GAP, this.floor(t), { ...stand, a1: -130, a2: -160, b1: 130, b2: 160 }, 0);
      const pose = keys(t, [[0, { ...stand, a1: -20, a2: -10, b1: 20, b2: 10 }], [0.22, down], [0.36, down], [0.62, stand], [0.74, half], [0.88, stand], [1.3, stand], [1.42, half], [1.56, stand], [1.72, stand], [1.84, half], [2.0, stand]]);
      const m = { x: this.bar(t)[0], y: this.floor(t), pose, arm: mix(1, 1.72, clamp((k - 0.5) / 0.5)) };
      const [x, y] = this.bar(t);
      const g = seg(t, 0.14, 0.3);
      return g < 1 ? { ...m, pose: blend(pose, reachTo(reachTo(m, 0, x - 200, y, -1), 1, x + 200, y, 1).pose, g) } : reachTo(reachTo(m, 0, x - 200, y, -1), 1, x + 200, y, 1);
    },
    // the right-hand plate is seen from the side until it comes off and turns
    ball(t) {
      const [x, y] = this.bar(min(t, 2.36));
      if (t < 2.36) return [x + 470, y];
      return dropIn(t, 2.36, x + 470, y);
    },
    thin: (t) => mix(0.2, 1, out3(seg(t, 2.36, 2.62))),
    rot: () => 0,
    size: 1.2,
    push(i, cx, t) {
      // every rep makes the letters jump
      let dy = 0;
      for (const r of [1.56, 2.0]) {
        const u = t - r - abs(cx - GAP) / 9000;
        if (u > 0) dy += 170 * exp(-6 * u) * abs(sin(10 * u));
      }
      return dy;
    },
    kit(t, p) {
      if (t < 1.1) p.fx.limb(GAP - 760, G - 26, 24, GAP + 760, G - 26, 24);
      // the bar and the other plate; dropped behind him at the end
      const [x, y] = this.bar(min(t, 2.36));
      const u = max(0, t - 2.36);
      const bx = x - 900 * u;
      const by = y + 900 * u - 5200 * u * u;
      const a = -2.6 * u;
      if (by > G - 2600) {
        const at = (d) => [bx + cos(a) * d, by + sin(a) * d];
        p.over.limb(...at(-560), 17, ...at(u ? 470 : 560), 17);
        const [lx, ly] = at(-470);
        drawSport("plate", p.gold, p.mark, lx, ly, r0 * 1.2, 0, 0.2, 1);
        const [cx, cy] = at(-425);
        p.over.limb(cx, cy - 34, 15, cx, cy + 34, 15);
        if (!u) p.over.limb(x + 425, y - 34, 15, x + 425, y + 34, 15);
      }
      for (const r of [0.88, 1.56, 2.0]) for (const s0 of [-470, 470]) spikes(p.fx, t, r, this.bar(r)[0] + s0, this.bar(r)[1], 220, 260, 9, 0.3);
      dust(p.fx, t, 0.04, GAP, G + 520, 240, 0.9);
    },
  },

  // off the block, through the water, then somebody pulls the plug
  swimming: {
    shape: "ring",
    born: [0.98, 1.14, 1.32, 1.52, 1.7],
    through: true,
    shots: [[0, -900, G + 1000, 2600], [0.5, -500, G + 900, 2700], [1.0, 500, G + 800, 3000], [1.7, 1350, G + 760, 3700], [2.3, 1450, G + 720, 3700], [T_SLAM, 1430, G + 200, 3600]],
    level(t) {
      return ROOF + 190 - 2860 * in2(seg(t, 2.34, T_LAND));
    },
    surface(x, t) {
      const wake = 60 * exp(-(((x - this.path(t)) / 420) ** 2)) * seg(t, 0.62, 0.8);
      const splash = 260 * exp(-(((x + 260) / 300) ** 2)) * ring(t, 0.6, 1.8, 5) * -1;
      return this.level(t) + 34 * sin(x / 170 + t * 7) + 18 * sin(x / 95 - t * 9) + wake + splash;
    },
    path: (t) => keys(t, [[0.6, -260], [0.8, 60], [2.2, 2420], [2.4, 2480]], (k) => k),
    man(t) {
      if (t < 0.2) return { x: -1330, y: G + 1240, pose: keys(t, [[0, { ...READY, lean: 20 }], [0.2, { ...READY, lean: 62, head: 10, a1: -40, a2: -30, b1: -46, b2: -36, l1: 64, l2: -34, r1: 60, r2: -36, hip: 218 }]]) };
      if (t < 0.62) {
        const k = seg(t, 0.2, 0.62);
        return { x: mix(-1330, -420, k), y: mix(G + 1240, G + 290, k) + 4 * k * (1 - k) * 520, pose: blend({ ...READY, lean: 62, l1: 64, l2: -34, r1: 60, r2: -36, hip: 218 }, FLAT, out3(clamp(k * 2.4))), rot: mix(24, 138, inOut(k)) };
      }
      // front crawl
      const x = this.path(t);
      const turn = t * 9.5;
      const pose = { ...FLAT, head: 6 * sin(turn), a1: 180 - ((turn * 57.3) % 360), b1: 180 - ((turn * 57.3 + 180) % 360), l1: 16 * sin(t * 40), l2: 20 * sin(t * 40 - 0.8), r1: -16 * sin(t * 40), r2: -20 * sin(t * 40 - 0.8) };
      pose.a2 = pose.a1 + 26;
      pose.b2 = pose.b1 + 26;
      const under = 1 - seg(t, 0.62, 0.86);
      const m = { x: x - 200, y: this.surface(x, min(t, 2.34)) - 290 - 240 * under, pose, rot: mix(138, 84, out3(1 - under)) };
      if (t < 2.4) return m;
      // washed upright as the water goes
      const k = seg(t, 2.4, T_FALL);
      return { x: mix(m.x, 1960, inOut(k)), y: mix(G + 460, G + 1000, out3(k)), pose: blend(pose, POSE.fall, out3(k)), rot: mix(84, 0, inOut(k)) };
    },
    ball(t) {
      // a ring is thrown in and floats
      if (t < 1.24) return arc(max(t, 0.7), [0.7, 3600, G + 2000], [1.24, 1980, G + 880], 420);
      if (t < 2.34) return [mix(1980, GAP, inOut(seg(t, 1.24, 2.3))), this.surface(GAP, t) + 70 - 150 * ring(t, 1.24, 1.7, 6)];
      return dropIn(t, 2.34, GAP, this.surface(GAP, 2.34) + 70);
    },
    rot: (t) => (t < 1.24 ? t * 9 : 11.16 + 0.24 * sin(t * 5)),
    size: 1.2,
    push: (i, cx, t) => (22 * sin(t * 6 + i)) * (1 - seg(t, 2.3, 2.6)),
    kit(t, p) {
      // the block
      if (t < 1.2) {
        p.ink.poly([[-1760, G - 900], [-1160, G - 900], [-1160, G + 1180], [-1200, G + 1240], [-1760, G + 1190]]);
      }
      const lv = this.level(t);
      if (lv > -1000) {
        const top = [];
        for (let x = -4200; x <= 7000; x += 70) top.push([x, this.surface(x, t)]);
        p.water.poly([...top, [7000, -5200], [-4200, -5200]]);
        for (const [off, w] of [[-120, 9], [-250, 7]])
          for (let i = 0; i < 26; i++) {
            const x = -2600 + i * 260 + off + ((t * 160) % 260);
            p.foam.limb(x, this.surface(x, t) + off, w, x + 110, this.surface(x + 110, t) + off, w);
          }
      }
      const drop = (t0, x, y, reach, n) => {
        const u = t - t0;
        if (u < 0 || u > 0.6) return;
        for (let i = 0; i < n; i++) {
          const a = rad(30 + (120 * i) / (n - 1));
          const v = reach * (0.7 + 0.6 * HASH(i + n));
          p.water.ellipse(x + cos(a) * v * u * 1.7, y + sin(a) * v * u * 2.6 - 3800 * u * u, 40 * (1 - u / 0.6), 40 * (1 - u / 0.6), 0, 14);
        }
      };
      drop(0.56, -260, ROOF + 200, 900, 13);
      drop(1.24, 1980, ROOF + 200, 620, 9);
      for (let q = 0.86; q < 2.3; q += 0.165) drop(q, this.path(q) + 180, ROOF + 210, 340, 5);
    },
  },

  // jab, jab, cross, hook... and the rope snaps
  boxing: {
    shape: "boxing",
    tool: "gloves",
    born: [0.52, 0.74, 1.0, 1.26, 1.52],
    through: true,
    flash: 1.52,
    shots: [[0, -500, G + 700, 2300], [0.6, -400, G + 720, 2200], [1.1, 100, G + 760, 2900], [1.6, 1000, G + 900, 4100], [2.2, 1350, G + 1150, 3900], [T_SLAM, 1430, G + 180, 3600]],
    hits: [[0.5, 1, 0.6], [0.72, 1, 0.7], [0.98, 0, 1], [1.24, 1, 0.8], [1.52, 0, 1.6]],
    man(t) {
      if (t > 2.3) return leapUp(t, 2.3, -740, G, CHEER);
      const guard = { ...READY, lean: 8, a1: 46, a2: 146, b1: 58, b2: 140, l1: 26, l2: 2, r1: -28, r2: -46, hip: 280 };
      const bounce = 26 * abs(sin(t * 11));
      let m = { x: keys(t, [[0, -1160], [0.34, -760], [1.45, -750], [1.52, -680], [1.8, -740]]), y: G + bounce, pose: guard };
      if (t > 1.62) {
        // both arms up, feet dancing
        const s0 = sin(t * 24);
        return { ...m, pose: { ...CHEER, l1: 10 + 26 * s0, l2: 4 + 18 * s0, r1: -10 - 26 * s0, r2: -8 - 18 * s0, a1: 116 + 10 * s0, b1: -116 + 10 * s0 } };
      }
      for (const [at, arm, force] of this.hits) {
        const k = t < at ? in2(seg(t, at - 0.09, at)) : 1 - out3(seg(t, at + 0.02, at + 0.17));
        if (k <= 0) continue;
        const lean = blend(m.pose, { ...m.pose, lean: 8 + 16 * force, l1: 38, r1: -40, r2: -56, hip: 268 }, k);
        m = { ...m, pose: lean };
        const s0 = shoulder(m);
        const hit = force > 1.2 ? [s0[0] + 170, G + 560] : [s0[0] + 235, G + 560];
        const rest = handOf(m, arm);
        m = reachTo(m, arm, mix(rest[0], hit[0], k), mix(rest[1], hit[1], k), 1);
      }
      return m;
    },
    swing(t) {
      let a = 0;
      for (const [at, , force] of this.hits) if (t > at) a += 0.42 * force * exp(-4.5 * (t - at)) * sin(9 * (t - at));
      return a;
    },
    ball(t) {
      if (t < 1.52) {
        const a = this.swing(t);
        const drop0 = pop(t, 0.02, 2, 7);
        return [-280 + sin(a) * 1100, G + 1660 - cos(a) * 1100 * drop0];
      }
      if (t < 2.4) return arc(t, [1.52, -260, G + 560], [2.4, GAP, G + 1700], 900);
      return dropIn(t, 2.4, GAP, G + 1700);
    },
    rot(t) {
      return t < 1.52 ? this.swing(t) : -(t - 1.52) * 12;
    },
    kit(t, p) {
      const b = this.ball(t);
      if (t < 1.52) p.fx.limb(-280, G + 3200, 13, b[0], b[1], 13);
      else if (t < 2.1) {
        // the loose rope whips
        const u = t - 1.52;
        const x = -280 + 260 * sin(u * 16) * exp(-3 * u);
        p.fx.limb(-280, G + 3200, 13, -280, G + 1700, 13);
        p.fx.limb(-280, G + 1700, 13, x, G + 1050 + 900 * u, 11);
      }
      this.hits.forEach(([at, , force]) => spikes(p.fx, t, at, -300, G + 560, 190, 300 * force + 60, force > 1 ? 18 : 10, 0.22 + 0.1 * force));
    },
  },
};

SCENES.padel = { ...SCENES.tennis, tool: "paddle" };
for (const scene of Object.values(SCENES)) scene.camera = [...scene.shots, ...ENDING];

// ---------------------------------------------------------------- one frame
export function introFrame(t, vw, vh, sport = "football") {
  if (t >= ALONE_START) return { bg: AL_NAVY, dark: true, layers: aloneLayers(t, vw, vh) };
  if (t >= LAYBACK_START) return { bg: LB_NAVY, dark: true, layers: laybackLayers(t, vw, vh) };
  const scene = SCENES[sport];
  const shape = SHAPES[sport] || "football";

  const cam = camera(t, scene?.camera || FOOTBALL_SHOTS);
  const view = lens(cam.x, cam.y, cam.w, vw, vh);
  const water = pen(view);
  const foam = pen(view);
  const fx = pen(view);
  const ink = pen(view);
  const gold = pen(view);
  const mark = pen(view);
  const over = pen(view);

  // big hits flash to inverted colours for a frame or two
  const flash = [[scene ? scene.flash ?? -1 : T_KICK, 0.05], [T_LAND, 0.085]].some(([a, d]) => t >= a && t < a + d);

  if (!scene) trail(fx, t);
  TOPROW.forEach(([ch], i) => {
    const fn = letterFn("top", i, t, scene);
    if (fn) ink.outline(GLYPHS.big[ch].c, fn);
  });
  LOWROW.forEach((_, i) => {
    const fn = letterFn("low", i, t, scene);
    if (fn) ink.outline(GLYPHS.big[LOWROW[i][0]].c, fn);
  });
  if (scene && t < T_LAND) scene.kit(t, { water, foam, fx, ink, gold, mark, over });

  // ball
  const [bx, by] = t >= T_SLAM ? BALL : scene ? scene.ball(t) : ballAt(t);
  const small = r0 * (scene?.size || ballSize(shape));
  const grown = t < T_SLAM ? small : small + (R - small) * pop(t, T_SLAM + 0.02, 2.2, 7);
  let bsx = t < T_SLAM && scene?.thin ? scene.thin(t) : 1;
  let bsy = 1;
  if (!scene) {
    for (const hit of [0.3, ...BOUNCE.map((b) => b[0])]) {
      const q = hit === 0.3 || t < hit + 0.3 ? ring(t, hit, 3.2, 11) : 0;
      bsy *= 1 - 0.34 * q;
      bsx *= 1 + 0.26 * q;
    }
    if (t >= T_KICK && t < T_GO) {
      bsx *= 0.74;
      bsy *= 1.16;
    }
    if (t > T_MEET + 0.07 && t < T_SLAM) {
      bsx *= 0.82;
      bsy *= 1.3;
    }
  }
  if (t >= T_SLAM) {
    const q = ring(t, T_SLAM, 2.4, 6.5);
    bsy *= 1 - 0.34 * q;
    bsx *= 1 + 0.24 * q;
  }
  const wave = t - T_LAND - 0.09;
  const hop = wave > 0 ? 150 * exp(-6 * wave) * abs(sin(9.5 * wave)) : 0;
  const turn = (q) => (scene?.rot ? scene.rot(q) : -q * 11);
  const tilt = shape === "rugby" ? 0.62 : 0;
  const spin = t < T_SLAM ? turn(t) : mix(turn(T_SLAM), scene?.rot ? 2 * PI * Math.round(turn(T_SLAM) / (2 * PI)) : -10 * PI, out3(seg(t, T_SLAM, T_SLAM + 0.7)));
  // at the end the ball crouches, jumps at the screen and swallows it
  const leap = in2(seg(t, GRASSROOTS_END + 0.1, LAYBACK_START - 0.03));
  const ready = sin(PI * seg(t, GRASSROOTS_END - 0.08, GRASSROOTS_END + 0.16));
  if (leap <= 0) {
    drawSport(shape, gold, mark, bx, by + hop - grown * (1 - bsy) - 40 * ready, grown, spin + tilt, bsx * (1 + 0.14 * ready), bsy * (1 - 0.2 * ready), t);
  }

  // player
  const me = !scene ? playerAt(t) : t >= T_LAND ? standAsT(t) : t >= T_FALL ? comeDown(t, scene.man(T_FALL)) : scene.man(t);
  const body = drawPlayer(ink, me.pose, me);
  if (scene?.tool) {
    const free = t - 2.1;
    if (scene.tool === "gloves") drawTool("gloves", ink, gold, body);
    else if (free < 0) drawTool(scene.tool, ink, gold, body);
    else if (free < 0.7) {
      // the racket or stick is thrown up in joy
      const from = scene.man(2.1);
      const h = handOf(from, 1);
      const w = free * 13;
      drawTool(scene.tool, ink, gold, { hands: [null, [0, 200, 0]], fn: (u, v) => [h[0] - 500 * free + u * cos(w) - v * sin(w), h[1] + 2600 * free - 3600 * free * free + u * sin(w) + v * cos(w)] });
    }
  }
  roots(ink, gold, mark, t);

  // hits
  if (!scene) {
    spikes(fx, t, T_KICK, -150, TOP + 210, 200, 520, 14, 0.36);
    BOUNCE.forEach(([bt, x]) => dust(fx, t, bt, x, TOP, 330, 0.9));
    dust(fx, t, 0.3, 20, TOP, 280, 0.8);
    dust(fx, t, T_KICK - 0.02, -440, TOP, 260, 0.8);
    for (let s = 0.14; s < 0.56; s += 0.126) dust(fx, t, s, mix(-2050, -560, s / 0.56) - 60, TOP, 130, 0.5);
    spikes(fx, t, T_LAUNCH, 2600, TOP + 620, 160, 520, 12, 0.34);
    spikes(fx, t, T_MEET, MEET[0] + 40, MEET[1] - 20, 220, 620, 16, 0.36);
  }
  spikes(fx, t, T_SLAM, BALL[0], BALL[1], 330, 760, 18, 0.42);
  dust(fx, t, T_SLAM, BALL[0], 0, 620, 1.3);
  spikes(fx, t, T_LAND, TX, 330, 480, 1150, 22, 0.5);
  dust(fx, t, T_LAND, TX, 0, 900, 1.6);
  if (!scene && t >= T_KICK && t < T_KICK + 0.12) burst(over, -170, TOP + 200, 430 * back(seg(t, T_KICK - 0.03, T_KICK + 0.06)), 15, 0.3);
  if (t >= T_LAND && t < T_LAND + 0.17) burst(over, TX, 340, 1010 * back(seg(t, T_LAND - 0.04, T_LAND + 0.08)), 22, 0.75);

  smallText(ink, "FIND YOUR MATCH. MAKE YOUR MARK.", WORD_W / 2, -1130, 196, 12, t, T_TAG, 0.011);

  const fg = flash ? PAPER : INK;
  const layers = [
    { d: water.d, fill: flash ? INK : "#BFDDF6" },
    { d: foam.d, fill: PAPER },
    { d: fx.d, fill: fg },
    { d: ink.d, fill: fg },
    { d: gold.d, fill: flash ? PAPER : GOLD },
    { d: mark.d, fill: flash ? INK : INK },
    { d: over.d, fill: fg },
  ];
  if (leap > 0) {
    // drawn in its own lens so it can fill any screen; its centre patch
    // becomes the Layback background
    const g2 = pen(view);
    const m2 = pen(view);
    const iris = pen(view);
    const big = (hypot(vw, vh) / view.s) * 0.62;
    const rr = R * (big / R) ** leap;
    const k = out3(clamp(leap * 1.6));
    const cx = mix(BALL[0], cam.x, k);
    const cy = mix(BALL[1], cam.y, k) + 260 * sin(PI * min(1, leap * 2)) * (1 - leap);
    drawSport(shape, g2, m2, cx, cy, rr, leap * 1.6, 1, 1, t);
    iris.ellipse(cx, cy, big * in2(seg(leap, 0.35, 1)), big * in2(seg(leap, 0.35, 1)), 0, 60);
    layers.push({ d: g2.d, fill: GOLD }, { d: m2.d, fill: INK }, { d: iris.d, fill: LB_NAVY });
  }
  return { bg: flash ? INK : PAPER, dark: flash, layers };
}
