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
export const INTRO_END = 7.6;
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
  tee: { lean: 0, head: 0, a1: -99, a2: -97, b1: 99, b2: 97, l1: 0, l2: 0, r1: 0, r2: 0, split: 44, foot: 0, hip: 300, tee: 1 },
  windup: { lean: 6, head: 6, a1: 78, a2: 118, b1: -88, b2: -70, l1: -62, l2: -132, r1: 16, r2: 2, split: 16, foot: 1, hip: 295, tee: 0 },
  kick: { lean: -20, head: 4, a1: -82, a2: -110, b1: 66, b2: 96, l1: 66, l2: 78, r1: -10, r2: -20, split: 12, foot: 1, hip: 298, tee: 0 },
  follow: { lean: -10, head: 4, a1: -60, a2: -80, b1: 40, b2: 80, l1: 96, l2: 100, r1: -4, r2: -16, split: 12, foot: 1, hip: 302, tee: 0 },
  crouch: { lean: 30, head: 22, a1: -66, a2: -50, b1: -80, b2: -62, l1: 82, l2: -48, r1: 74, r2: -52, split: 24, foot: 1, hip: 150, tee: 0 },
  launch: { lean: 2, head: -6, a1: 138, a2: 162, b1: -138, b2: -162, l1: -6, l2: -16, r1: 8, r2: -8, split: 26, foot: 1, hip: 300, tee: 0 },
  tuck: { lean: 34, head: 34, a1: 60, a2: 104, b1: 48, b2: 96, l1: 118, l2: -14, r1: 106, r2: -22, split: 20, foot: 0.4, hip: 220, tee: 0 },
  chamber: { lean: -14, head: 10, a1: -112, a2: -128, b1: 112, b2: 132, l1: 104, l2: 20, r1: 24, r2: -70, split: 20, foot: 1, hip: 300, tee: 0 },
  stomp: { lean: 14, head: 16, a1: -104, a2: -132, b1: 108, b2: 136, l1: 10, l2: 8, r1: 84, r2: -48, split: 20, foot: 1, hip: 300, tee: 0 },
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
function drawPlayer(ink, p, { x, y, rot = 0, sx = 1, sy = 1 }) {
  const hy = p.hip;
  const tee = clamp(p.tee || 0); // thickens into letter weight as he becomes the t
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
    ink.limb(h[0], h[1], 60, k[0], k[1], mix(53, 56, tee), fn);
    ink.limb(k[0], k[1], mix(53, 56, tee), f[0], f[1], mix(48, 58, tee), fn);
    if (p.foot > 0.05) {
      const toe = down(f[0], f[1], t2 + 78, 62 * p.foot);
      ink.limb(f[0], f[1], 46, toe[0], toe[1], 36, fn);
    }
  }
  ink.limb(0, hy, mix(92, 104, tee), nx, ny - mix(20, 58, tee), mix(92, 104, tee), fn);
  const shx = nx * 0.92;
  const shy = hy + (ny - hy) * 0.92;
  for (const [a1, a2] of [[p.a1, p.a2], [p.b1, p.b2]]) {
    const e = down(shx, shy, a1, ARM);
    const h = down(e[0], e[1], a2, ARM);
    ink.limb(shx, shy, mix(62, 70, tee), e[0], e[1], mix(57, 68, tee), fn);
    ink.limb(e[0], e[1], mix(57, 68, tee), h[0], h[1], mix(52, 66, tee), fn);
  }
  const ha = rad(p.lean + p.head);
  const head = fn(nx + sin(ha) * 196, ny + cos(ha) * 196);
  ink.ellipse(head[0], head[1], 104 * sx, 104 * sy, rad(-rot));
}

// ---------------------------------------------------------------- layout
const TOP = 935; // baseline of "grass"; "roots" stands on 0
const XH = 561; // height of the small letters
const R = 292; // the ball as an o
const r0 = 165; // the ball in play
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
  if (t < 0.3) return [20, mix(TOP + 1900, g, in2(t / 0.3))];
  if (t < T_KICK) return arc(t, [0.3, 20, g], [T_KICK, 20, g + 60], 330);
  if (t < T_GO) return [20 + 26 * seg(t, T_KICK, T_GO), g + 60];
  let from = [T_GO, 46, g + 60];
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
  if (t < 0.56) {
    // sprint in; the plant foot arrives just behind the ball
    const k = seg(t, 0, 0.56);
    return { x: mix(-2050, -560, k), y: TOP, pose: runPose(t * 25 - 0.4) };
  }
  if (t < T_KICK) {
    const k = seg(t, 0.56, T_KICK);
    const x = mix(-560, -440, out3(k));
    const p = k < 0.55 ? blend(runPose(0.56 * 25 - 0.4), POSE.windup, out3(k / 0.55)) : blend(POSE.windup, POSE.kick, in2((k - 0.55) / 0.45));
    return { x, y: TOP, pose: p };
  }
  if (t < T_GO) return { x: -440, y: TOP, pose: POSE.kick, sx: 1.05, sy: 0.97 };
  if (t < 0.96) {
    const k = seg(t, T_GO, 0.96);
    return { x: mix(-440, -330, k), y: TOP + 60 * sin(PI * k), pose: blend(POSE.kick, POSE.follow, out3(k)) };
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
    const x = mix(2620, MEET[0] + 40, k) + 420 * sin(PI * k);
    const y = mix(TOP + XH, MEET[1] + 40, 1 - (1 - k) ** 2);
    let p;
    if (k < 0.22) p = blend(POSE.crouch, POSE.launch, out3(k / 0.22));
    else if (k < 0.45) p = blend(POSE.launch, POSE.tuck, out3((k - 0.22) / 0.23));
    else if (k < 0.78) p = blend(POSE.tuck, POSE.chamber, inOut((k - 0.45) / 0.33));
    else p = blend(POSE.chamber, POSE.stomp, in2((k - 0.78) / 0.22));
    return { x, y, pose: p, rot: -360 * inOut(seg(k, 0.12, 0.8)), sx: 1 - 0.12 * ring(t, T_LAUNCH, 2, 9), sy: 1 + 0.2 * ring(t, T_LAUNCH, 2, 9) };
  }
  if (t < T_MEET + 0.07) return { x: MEET[0] + 40, y: MEET[1] + 40, pose: POSE.stomp };
  if (t < T_LAND) {
    const k = seg(t, T_MEET + 0.07, T_LAND);
    // hang for a moment, look down, then drop
    const fall = clamp((k - 0.3) / 0.7);
    const y = k < 0.3 ? MEET[1] + 40 + 130 * sin((PI / 2) * (k / 0.3)) : mix(MEET[1] + 170, 0, fall ** 1.8);
    return { x: mix(MEET[0] + 40, TX, out3(k)), y, pose: blend(POSE.stomp, POSE.fall, out3(clamp(k * 2.6))), sy: 1 + 0.16 * fall, sx: 1 - 0.08 * fall };
  }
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
function letterFn(row, i, t) {
  const top = row === "top";
  const [ch, x0] = top ? TOPROW[i] : LOWROW[i];
  const w = GLYPHS.big[ch].a;
  const cx = x0 + w / 2;
  const born = top ? BORN[i] : [T_SLAM + 0.07, T_SLAM + 0.02, T_LAND + 0.05][i];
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
    STEPS.forEach(([st, stx], n) => {
      if (n > 3 || abs(stx - cx) > 330) return;
      const u = t - st;
      if (u <= 0) return;
      const q = exp(-8 * u) * cos(2 * PI * 2.6 * u) * clamp(u / 0.03);
      sy *= 1 - 0.26 * q;
      sx *= 1 + 0.16 * q;
    });
    if (i === 4) bend = boardBend(t);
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
const SHOTS = [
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
function camera(t) {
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
  const shake = 70 * ring(t, T_SLAM, 9, 13) + 120 * ring(t, T_LAND, 9, 10) + 40 * ring(t, T_KICK, 10, 16);
  return { x: val(1) + shake * 0.35, y: val(2) + shake, w: val(3) };
}
function lens(x, y, w, vw, vh) {
  const s = min(vw / w, vh / (w * 0.92));
  return { s, ox: vw / 2 - x * s, oy: vh / 2 + y * s };
}

// ---------------------------------------------------------------- Layback
// A person stands up, sighs, and lies back with hands behind the head. The
// legs slide out, shove the word along, and the body is the L.
const LB = { r: 94, lean: 25, spine: 440, leg: 350, x: 330, mid: 2220 };
export function laybackLayers(t, vw, vh, ink = "#FFFFFF", head = LB_SKY, small = LB_SOFT) {
  const u = t - LAYBACK_START;
  const view = lens(LB.mid, 400, 5500, vw, vh);
  const body = pen(view);
  const face = pen(view);
  const soft = pen(view);
  const rise = pop(u, 0.02, 2.2, 8);
  const lieT = 0.66;
  // breathe in, then drop back
  const inhale = sin(PI * seg(u, lieT - 0.24, lieT));
  const lie = u < lieT ? -0.16 * inhale : pop(u, lieT, 1.25, 5);
  const slide = clamp(pop(u, lieT + 0.05, 1.5, 6.2), 0, 1.25);
  const rest = sin((u - 1.5) * 2.2) * seg(u, 1.5, 1.9);
  const { r } = LB;
  const a = rad(LB.lean * lie + 1.4 * rest);
  const spine = LB.spine * rise * (1 + 0.07 * inhale);
  const along = (d, side = 0) => [LB.x - sin(a) * d - cos(a) * side, r + cos(a) * d - sin(a) * side];
  const start = LB.x + r + 24;
  const push = LB.leg + 88;
  if (u > 0) {
    const sh = along(spine);
    body.limb(LB.x, r, r, sh[0], sh[1], r);
    const reach = LB.leg * slide;
    if (reach > 4) {
      body.limb(LB.x, r, r, LB.x + reach, r - 6 * slide, r * 0.94);
      // a relaxed foot, toes up
      const toe = clamp(slide) * (118 + 10 * rest);
      body.limb(LB.x + reach + 24, r, 66, LB.x + reach + 40, r + toe, 52);
    }
    const neck = spine + r + 150;
    const fold = clamp(pop(u, lieT + 0.14, 1.7, 7), 0, 1.12);
    if (fold > 0.02) {
      const root = along(spine + 34, 30);
      const el = along(spine + mix(40, 205, fold), mix(30, 268, fold));
      const hand = along(mix(spine + 60, neck + 62, fold), mix(30, 96, fold));
      body.limb(root[0], root[1], 46, el[0], el[1], 40);
      body.limb(el[0], el[1], 40, hand[0], hand[1], 36);
    }
    const c = along(neck, -4 + 7 * rest);
    const pr = 132 * clamp(rise, 0, 1.15);
    face.ellipse(c[0], c[1], pr, pr);
  }
  let x = start;
  [..."ayback"].forEach((ch, i) => {
    const g = GLYPHS.big[ch];
    const born = 0.13 + i * 0.045;
    if (u > born) {
      const s = pop(u, born, 2.2, 8);
      const hit = u - (lieT + 0.07 + i * 0.03);
      const shove = hit > 0 ? clamp(pop(u, lieT + 0.05 + i * 0.012, 1.5, 6.2), 0, 1.25) : 0;
      const tip = hit > 0 ? 0.4 * exp(-4.4 * hit) * sin(10.5 * hit) : 0;
      const cx = x + push * shove + g.a / 2;
      const sx = 2 - clamp(s, 0.6, 1.3);
      body.outline(g.c, (px, py) => [cx + (px - g.a / 2) * sx - tip * py, py * s]);
    }
    x += g.a - 14;
  });
  smallText(soft, "made by", LB.mid, 1290, 330, 22, u, 1.0, 0.03);
  return [
    { d: soft.d, fill: small },
    { d: body.d, fill: ink },
    { d: face.d, fill: head },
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
  for (const [x, y, w] of [[0, -400, 100], [-270, -330, 60], [270, -330, 60], [-500, -150, 60], [500, -150, 60]]) {
    const side = Math.sign(x);
    const c = [[TX + side * 38, 60], [TX + side * 60, -110], [TX + x * 0.75, y * 0.35], [TX + x, y]];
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

// ---------------------------------------------------------------- one frame
export function introFrame(t, vw, vh) {
  if (t >= LAYBACK_START) return { bg: LB_NAVY, dark: true, layers: laybackLayers(t, vw, vh) };

  const cam = camera(t);
  const view = lens(cam.x, cam.y, cam.w, vw, vh);
  const fx = pen(view);
  const ink = pen(view);
  const gold = pen(view);
  const mark = pen(view);
  const over = pen(view);

  // big hits flash to inverted colours for a frame or two
  const flash = [[T_KICK, 0.05], [T_LAND, 0.085]].some(([a, d]) => t >= a && t < a + d);

  trail(fx, t);
  TOPROW.forEach(([ch], i) => {
    const fn = letterFn("top", i, t);
    if (fn) ink.outline(GLYPHS.big[ch].c, fn);
  });
  LOWROW.forEach((_, i) => {
    const fn = letterFn("low", i, t);
    if (fn) ink.outline(GLYPHS.big[LOWROW[i][0]].c, fn);
  });

  // ball
  const [bx, by] = ballAt(t);
  const grown = t < T_SLAM ? r0 : r0 + (R - r0) * pop(t, T_SLAM + 0.02, 2.2, 7);
  let bsx = 1;
  let bsy = 1;
  for (const hit of [0.3, ...BOUNCE.map((b) => b[0])]) {
    const q = hit === 0.3 || t < hit + 0.3 ? ring(t, hit, 3.2, 11) : 0;
    bsy *= 1 - 0.34 * q;
    bsx *= 1 + 0.26 * q;
  }
  if (t >= T_SLAM) {
    const q = ring(t, T_SLAM, 2.4, 6.5);
    bsy *= 1 - 0.34 * q;
    bsx *= 1 + 0.24 * q;
  }
  if (t >= T_KICK && t < T_GO) {
    bsx *= 0.74;
    bsy *= 1.16;
  }
  if (t > T_MEET + 0.07 && t < T_SLAM) {
    bsx *= 0.82;
    bsy *= 1.3;
  }
  const wave = t - T_LAND - 0.09;
  const hop = wave > 0 ? 150 * exp(-6 * wave) * abs(sin(9.5 * wave)) : 0;
  const spin = t < T_SLAM ? -t * 11 : mix(-T_SLAM * 11, -10 * PI, out3(seg(t, T_SLAM, T_SLAM + 0.7)));
  // at the end the ball crouches, jumps at the screen and swallows it
  const leap = in2(seg(t, GRASSROOTS_END + 0.1, LAYBACK_START - 0.03));
  const ready = sin(PI * seg(t, GRASSROOTS_END - 0.08, GRASSROOTS_END + 0.16));
  if (leap <= 0) {
    drawBall(gold, mark, bx, by + hop - grown * (1 - bsy) - 40 * ready, grown, spin, bsx * (1 + 0.14 * ready), bsy * (1 - 0.2 * ready));
  }

  // player
  const me = playerAt(t);
  drawPlayer(ink, me.pose, me);
  roots(ink, gold, mark, t);

  // hits
  spikes(fx, t, T_KICK, -170, TOP + 210, 200, 520, 14, 0.36);
  BOUNCE.forEach(([bt, x]) => dust(fx, t, bt, x, TOP, 330, 0.9));
  dust(fx, t, 0.3, 20, TOP, 280, 0.8);
  dust(fx, t, T_KICK - 0.02, -440, TOP, 260, 0.8);
  for (let s = 0.14; s < 0.56; s += 0.126) dust(fx, t, s, mix(-2050, -560, s / 0.56) - 60, TOP, 130, 0.5);
  spikes(fx, t, T_LAUNCH, 2600, TOP + 620, 160, 520, 12, 0.34);
  spikes(fx, t, T_MEET, MEET[0] + 40, MEET[1] - 20, 220, 620, 16, 0.36);
  spikes(fx, t, T_SLAM, BALL[0], BALL[1], 330, 760, 18, 0.42);
  dust(fx, t, T_SLAM, BALL[0], 0, 620, 1.3);
  spikes(fx, t, T_LAND, TX, 330, 480, 1150, 22, 0.5);
  dust(fx, t, T_LAND, TX, 0, 900, 1.6);
  if (t >= T_KICK && t < T_KICK + 0.12) burst(over, -190, TOP + 200, 430 * back(seg(t, T_KICK - 0.03, T_KICK + 0.06)), 15, 0.3);
  if (t >= T_LAND && t < T_LAND + 0.17) burst(over, TX, 340, 1010 * back(seg(t, T_LAND - 0.04, T_LAND + 0.08)), 22, 0.75);

  smallText(ink, "FIND YOUR MATCH. MAKE YOUR MARK.", WORD_W / 2, -1130, 196, 12, t, T_TAG, 0.011);

  const fg = flash ? PAPER : INK;
  const layers = [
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
    const big = (hypot(vw, vh) / view.s) * 2.1;
    const rr = R * (big / R) ** leap;
    const k = out3(clamp(leap * 1.6));
    drawBall(g2, m2, mix(BALL[0], cam.x, k), mix(BALL[1], cam.y, k) + 260 * sin(PI * min(1, leap * 2)) * (1 - leap), rr, leap * 1.6, 1, 1);
    layers.push({ d: g2.d, fill: GOLD }, { d: m2.d, fill: LB_NAVY });
  }
  return { bg: flash ? INK : PAPER, dark: flash, layers };
}
