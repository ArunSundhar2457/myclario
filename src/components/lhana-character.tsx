import { useEffect, useRef } from "react";
import { makeHead, type HeadPainter } from "./lhana-face";

export type Mood = "welcome" | "listening" | "thinking" | "reply" | "running" | "celebrating";
type Point = [number, number];
type Pose = Record<Mood, number>;
type Shot = "portrait" | "full";
const moods: Mood[] = ["welcome", "listening", "thinking", "reply", "running", "celebrating"];
const tau = 2 * Math.PI;
const ink = "#262232",
  skin = "#e2a077",
  skinLight = "#f4bd93";
let headReady: Promise<HeadPainter> | undefined;

function line(c: CanvasRenderingContext2D, points: Point[], color: string, width: number) {
  c.beginPath();
  c.moveTo(...points[0]);
  for (const p of points.slice(1)) c.lineTo(...p);
  c.strokeStyle = color;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.lineWidth = width;
  c.stroke();
}
function shape(
  c: CanvasRenderingContext2D,
  path: string,
  fill: string | CanvasGradient,
  stroke?: string,
  width = 1.1,
) {
  const p = new Path2D(path);
  c.fillStyle = fill;
  c.fill(p);
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.lineJoin = "round";
    c.stroke(p);
  }
}
function oval(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  c.fillStyle = fill;
  c.fill();
}
function gradient(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  x2: number,
  y2: number,
  stops: string[],
) {
  const g = c.createLinearGradient(x, y, x2, y2);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}

// Two rigid segments meet at the knee or elbow. The end point is driven by
// the footfall/hand target, so the limbs keep their length through the cycle.
function joint(a: Point, b: Point, upper: number, lower: number, bend: number): Point {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    d = Math.max(0.01, Math.hypot(x, y));
  const reach = Math.min(upper + lower - 0.01, Math.max(Math.abs(upper - lower) + 0.01, d));
  const along = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const across = Math.sqrt(Math.max(0, upper * upper - along * along)) * bend;
  return [a[0] + (x * along - y * across) / d, a[1] + (y * along + x * across) / d];
}
function footCycle(phase: number, stride: number): Point {
  const p = phase - Math.floor(phase),
    contact = 0.42;
  if (p < contact) return [stride * (0.5 - p / contact), 0];
  const u = (p - contact) / (1 - contact);
  return [-stride * 0.5 * Math.cos(u * Math.PI), -31 * Math.sin(u * Math.PI) ** 1.35];
}
function leg(
  c: CanvasRenderingContext2D,
  side: number,
  run: number,
  phase: number,
  hipY: number,
  jump: number,
) {
  const [step, lift] = footCycle(phase, 49);
  const hip: Point = [side * (9 - 5 * run), hipY],
    ankle: Point = [side * 12 * (1 - run) + run * step, 226 + jump * 0.72 + lift * run];
  const k = joint(hip, ankle, 39, 38, -1);
  line(c, [hip, k], ink, 16);
  line(c, [hip, k], side < 0 ? "#31334d" : "#454662", 13.4);
  line(c, [k, ankle], ink, 13.2);
  line(c, [k, ankle], side < 0 ? "#34354e" : "#474963", 10.7);
  line(
    c,
    [
      [k[0] - 2, k[1] + 3],
      [ankle[0] - 2, ankle[1] - 6],
    ],
    "#66637c",
    1.2,
  );
  c.save();
  c.translate(...ankle);
  c.rotate(lift * run * 0.012);
  shape(
    c,
    "M-6 -4 Q0 -2 5 -4 L8 1 Q18 2 17 6 Q15 10 -6 8 Q-10 7 -6 -4Z",
    side < 0 ? "#9588b0" : "#c1ace4",
    ink,
  );
  shape(c, "M-8 5 Q4 8 17 4 L18 7 Q10 11 -8 9Z", "#ede7f0", ink, 0.8);
  line(
    c,
    [
      [4, 0],
      [8, -0.5],
    ],
    "#fff1df",
    1.4,
  );
  c.restore();
}
function palm(
  c: CanvasRenderingContext2D,
  p: Point,
  angle: number,
  pointing: number,
  spread: number,
) {
  c.save();
  c.translate(...p);
  c.rotate(angle);
  shape(
    c,
    "M-4 1 Q-5 -2 -3 -5 Q0 -8 4 -5 Q8 -4 7 -1 Q7 1 5 1 Q7 2 4 4 Q2 6 -2 4Z",
    skinLight,
    "#875a50",
    0.85,
  );
  if (spread > 0.02) {
    for (let n = 0; n < 4; n++) {
      const x = -2.8 + n * 2.05;
      const tip: Point = [x + (n - 1.5) * spread, -3.5 - (4 + (n === 1 ? 2 : 0)) * spread];
      line(c, [[x, -2], tip], "#976451", 2.4);
      line(c, [[x, -2], tip], skinLight, 1.65);
    }
  }
  if (pointing > 0.02) {
    line(
      c,
      [
        [1, -3],
        [3, -4 - pointing * 7],
      ],
      "#a36a55",
      3.4,
    );
    line(
      c,
      [
        [1, -3],
        [3, -4 - pointing * 7],
      ],
      skinLight,
      2.4,
    );
  }
  c.restore();
}
function arm(c: CanvasRenderingContext2D, side: number, hand: Point, w: Pose) {
  const shoulder: Point = [side * (18 - 7 * w.running), 111];
  const normal = joint(shoulder, hand, 25, 24, side < 0 ? 1 : -1);
  const waveElbow = joint(shoulder, hand, 25, 24, side < 0 ? -1 : 1);
  const lift = w.celebrating + (side > 0 ? w.welcome : 0);
  const runElbow = joint(shoulder, hand, 25, 24, 1);
  const e: Point = [
    normal[0] + lift * (waveElbow[0] - normal[0]) + w.running * (runElbow[0] - normal[0]),
    normal[1] + lift * (waveElbow[1] - normal[1]) + w.running * (runElbow[1] - normal[1]),
  ];
  line(c, [shoulder, e, hand], ink, 14.2);
  line(c, [shoulder, e, hand], side < 0 ? "#22243d" : "#393750", 11.9);
  const hx = hand[0] + (e[0] - hand[0]) * 0.15,
    hy = hand[1] + (e[1] - hand[1]) * 0.15;
  line(c, [[hx, hy], hand], "#514e67", 10.8);
  line(
    c,
    [
      [shoulder[0] - 2, shoulder[1]],
      [e[0] - 2, e[1] - 2],
    ],
    side < 0 ? "#76668e" : "#ad88d3",
    1.45,
  );
  palm(c, hand, side * 0.3, side > 0 ? w.thinking : 0, lift);
}
function mixedHand(side: number, w: Pose, t: number, gait: number): Point {
  const wave = Math.sin(t * 5.5);
  const cycle = Math.sin(gait * tau + (side < 0 ? 0 : Math.PI));
  const rest: Point = [side * 24, 151];
  const options: Record<Mood, Point> = {
    welcome: side < 0 ? rest : [33 + 3 * wave, 91 + 3 * Math.cos(t * 5.5)],
    listening: side < 0 ? [-18, 150] : [14, 141],
    thinking: side < 0 ? [8, 140] : [5 + Math.sin(t * 2.6) * 0.9, 105 + Math.cos(t * 2.6) * 0.6],
    reply: side < 0 ? rest : [34, 117 + 4 * Math.sin(t * 3.4)],
    running: [side * 4 + 32 * cycle + 14, 122 - 9 * cycle],
    celebrating: [side * (33 + 3 * wave), 91 + wave * 2],
  };
  return moods.reduce<Point>(
    (p, m) => [p[0] + w[m] * options[m][0], p[1] + w[m] * options[m][1]],
    [0, 0],
  );
}
function draw(
  c: CanvasRenderingContext2D,
  head: HeadPainter,
  w: Pose,
  t: number,
  gait: number,
  shot: Shot,
  direction: number,
) {
  const run = w.running,
    thinking = w.thinking,
    happy = w.celebrating;
  const wave = Math.sin(t * 2.1),
    breath = 1.2 * wave;
  const contact = Math.cos(gait * tau * 2);
  const jump = -Math.max(0, Math.sin(t * 5.4)) * 6 * happy;
  const hip = 153 + contact * 3 * run + jump + breath * 0.35;
  if (shot === "full") oval(c, 0, 236, 22 - contact * 2 * run, 3.3, "rgba(64,43,89,.16)");
  c.save();
  c.scale(direction, 1);
  leg(c, -1, run, gait, hip, jump);
  leg(c, 1, run, gait + 0.5, hip, jump);
  c.translate(0, hip);
  c.rotate(((13 * run - 3 * thinking + wave * 0.8) * Math.PI) / 180);
  c.translate(0, -153 + breath * 0.55);
  arm(c, -1, mixedHand(-1, w, t, gait), w);
  const satin = gradient(c, -22, 110, 23, 149, ["#181c37", "#47445f", "#20233d", "#34314e"]);
  shape(
    c,
    "M-13 104 Q-23 103 -24 114 L-19 129 Q-14 140 -17 151 Q-4 156 17 152 Q14 138 19 128 L24 113 Q22 106 12 104Z",
    satin,
    ink,
    1.5,
  );
  shape(c, "M-11 103 L12 104 7 119 0 132 -8 116Z", "#a192c0", ink, 0.8);
  shape(c, "M-9 101 Q-2 98 7 100 L10 105 Q4 113 -1 114 Q-8 109 -9 101Z", skin, "#976854", 0.7);
  shape(c, "M-18 104 L-10 101 -1 124 -12 115 -9 113Z", "#605776", ink, 1);
  shape(c, "M16 102 L10 101 0 125 14 114 11 111Z", "#746688", ink, 1);
  line(
    c,
    [
      [12, 111],
      [4, 122],
      [-6, 148],
    ],
    "#dbc5aa",
    1,
  );
  line(
    c,
    [
      [-11, 135],
      [-15, 144],
    ],
    "#b1a0d2",
    1.25,
  );
  line(
    c,
    [
      [11, 136],
      [8, 145],
    ],
    "#b1a0d2",
    1.25,
  );
  shape(c, "M-17 149 Q0 152 17 148 L17 153 Q-1 157 -17 153Z", "#28273e", ink, 0.8);
  line(
    c,
    [
      [-16, 151],
      [-3, 153],
      [16, 151],
    ],
    "#9675c9",
    1.1,
  );
  line(
    c,
    [
      [-8, 106],
      [0, 111],
      [8, 106],
    ],
    "#e9bb74",
    1.1,
  );
  oval(c, 0, 112, 1.1, 1.7, "#ffe5ac");
  c.save();
  c.translate(11, 122);
  c.scale(direction, 1);
  c.beginPath();
  c.arc(0, 0, 3.5, 0.7, 5.7);
  c.strokeStyle = "#c490ff";
  c.lineWidth = 2.4;
  c.lineCap = "round";
  c.stroke();
  c.restore();

  const tilt =
    thinking * (-0.135 + 0.021 * Math.sin(t * 2)) +
    w.listening * 0.085 +
    run * (-0.07 + 0.03 * Math.sin(gait * tau)) +
    w.reply * 0.035 * Math.sin(t * 4) +
    0.016 * wave;
  c.save();
  c.translate(thinking * -1.3 + run * 3, 103 + breath * 0.15);
  c.rotate(tilt);
  c.scale(0.317 * (1 - 0.24 * run), 0.317);
  const blinkPhase = t % 3.72;
  const blink = Math.max(0, 1 - Math.abs(blinkPhase - 0.13) / 0.13);
  head(c, {
    blink: Math.sin((blink * Math.PI) / 2),
    lookX: thinking * (2 + 1.8 * Math.sin(t * 1.8)) + run * 2.8,
    lookY: thinking * -3.7 + w.listening * 1.8,
    ponder: thinking,
    smile: happy + w.reply * 0.8,
    turn: run * 0.95 + w.thinking * 0.25,
    sway:
      run * (-10 + 5 * Math.sin(gait * tau - 0.6)) +
      4 * thinking * Math.sin(t * 2 - 0.5) +
      2 * wave,
  });
  c.restore();
  arm(c, 1, mixedHand(1, w, t, gait), w);
  c.restore();
  c.restore();
}

export function Character({
  mood,
  paused = false,
  shot = "portrait",
  direction = 1,
  pace = 1.65,
}: {
  mood: Mood;
  paused?: boolean;
  shot?: Shot;
  direction?: number;
  pace?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ mood, paused, shot, direction, pace });
  const refresh = useRef<() => void>(() => {});
  useEffect(() => {
    state.current = { mood, paused, shot, direction, pace };
    refresh.current();
  }, [mood, paused, shot, direction, pace]);
  useEffect(() => {
    const el = canvas.current!;
    const c = el.getContext("2d");
    if (!c) return;
    let alive = true,
      visible = false,
      raf = 0,
      time = 0.65,
      gait = 0.1,
      last = 0;
    let head: HeadPainter | undefined;
    const prefs = matchMedia("(prefers-reduced-motion: reduce)");
    const weights = Object.fromEntries(
      moods.map((m) => [m, Number(m === state.current.mood)]),
    ) as Pose;
    function paint(now: number) {
      raf = 0;
      if (!alive || !visible || !head || !c || document.hidden) return;
      const { mood, paused, shot, direction, pace } = state.current;
      const still = paused || prefs.matches;
      const dt = last ? Math.min((now - last) / 1000, 0.045) : 0;
      last = now;
      if (!still) {
        time += dt;
        gait += dt * pace;
      }
      const mix = still ? 1 : 1 - Math.exp(-dt * 8.3);
      for (const m of moods) weights[m] += (Number(m === mood) - weights[m]) * mix;
      const full = shot === "full",
        vw = full ? 155 : 115,
        vh = full ? 250 : 122;
      const cw = el.clientWidth,
        ch = el.clientHeight,
        dpr = Math.min(devicePixelRatio || 1, 2);
      if (cw && ch) {
        const width = Math.round(cw * dpr),
          height = Math.round(ch * dpr);
        if (el.width !== width || el.height !== height) {
          el.width = width;
          el.height = height;
        }
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, width, height);
        const scale = Math.min(width / vw, height / vh);
        c.save();
        c.translate(width / 2, (height - vh * scale) / 2 - (full ? 0 : 26) * scale);
        c.scale(scale, scale);
        draw(c, head, weights, time, gait, shot, direction);
      }
      if (!still) raf = requestAnimationFrame(paint);
    }
    const wake = () => {
      if (!alive) return;
      cancelAnimationFrame(raf);
      last = 0;
      raf = requestAnimationFrame(paint);
    };
    refresh.current = wake;
    const observer = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? false;
      wake();
    });
    observer.observe(el);
    const size = new ResizeObserver(wake);
    size.observe(el);
    prefs.addEventListener("change", wake);
    document.addEventListener("visibilitychange", wake);
    (headReady ??= makeHead())
      .then((h) => {
        if (alive) {
          head = h;
          wake();
        }
      })
      .catch(() => {
        headReady = undefined;
        if (alive) el.classList.add("lh-character-fallback");
      });
    return () => {
      alive = false;
      refresh.current = () => {};
      cancelAnimationFrame(raf);
      observer.disconnect();
      size.disconnect();
      prefs.removeEventListener("change", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);
  return <canvas ref={canvas} className="lh-character" data-mood={mood} aria-hidden="true" />;
}
