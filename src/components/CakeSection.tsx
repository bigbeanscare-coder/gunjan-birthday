import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue } from "framer-motion";
import { audio } from "../lib/audio";
import { startBlowDetector } from "../lib/blow";
import { richConfetti, smallPop } from "../lib/confetti";

/* ------------------------------- cake geometry ------------------------------- */
const CX = 200;
const CY = 150;
const RX = 132;
const RY = 46;
const CH = 98;
const N = 8;
const STEP = 360 / N;
const BACK_TO_FRONT = [5, 6, 4, 7, 0, 3, 1, 2];

const rad = (d: number) => (d * Math.PI) / 180;
type Pt = { x: number; y: number };
const P = (a: number, r = 1, dy = 0): Pt => ({
  x: CX + RX * r * Math.cos(rad(a)),
  y: CY + RY * r * Math.sin(rad(a)) + dy,
});
const s = (p: Pt) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
const topD = (a0: number, a1: number, dy = 0) => `M${s(P(a0, 0, dy))} L${s(P(a0, 1, dy))} A${RX} ${RY} 0 0 1 ${s(P(a1, 1, dy))} Z`;
const bandD = (a0: number, a1: number, y0: number, y1: number) =>
  `M${s(P(a0, 1, y0))} A${RX} ${RY} 0 0 1 ${s(P(a1, 1, y0))} L${s(P(a1, 1, y1))} A${RX} ${RY} 0 0 0 ${s(P(a0, 1, y1))} Z`;
const faceD = (a: number, y0: number, y1: number) =>
  `M${s(P(a, 0, y0))} L${s(P(a, 1, y0))} L${s(P(a, 1, y1))} L${s(P(a, 0, y1))} Z`;

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

const FROST = "#fffaf5";
const SIDE = "#f9cdd4";
const GOLD = "#d8b57a";
const SPONGE = "#f5dcb0";
const LAYERS: [number, number, string][] = [
  [0, 7, "#fffaf5"],
  [7, 31, SPONGE],
  [31, 37, "#fff3ea"],
  [37, 41, "#e8647f"],
  [41, 65, SPONGE],
  [65, 71, "#fff3ea"],
  [71, 75, "#e8647f"],
  [75, 98, SPONGE],
];

const CANDLES = [
  { x: 160, y: 154, h: 36, c: 0 },
  { x: 181, y: 150, h: 42, c: 1 },
  { x: 200, y: 160, h: 48, c: 2 },
  { x: 219, y: 150, h: 42, c: 1 },
  { x: 240, y: 154, h: 36, c: 0 },
];
const OUT_ORDER = [2, 1, 3, 0, 4];

/* ---------------------------------- pieces ---------------------------------- */
function Berry({ kind, x, y }: { kind: number; x: number; y: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <ellipse cx="0" cy="3" rx="9" ry="3" fill="#7a3a4a" opacity=".22" />
      {kind === 0 ? (
        <>
          <path d="M0 -13 C9 -13 11 -3 0 7 C-11 -3 -9 -13 0 -13Z" fill="url(#berryG)" />
          {[[-4, -6], [3, -7], [0, -1], [-3, 1], [4, -2]].map(([a, b], i) => (
            <ellipse key={i} cx={a} cy={b} rx=".9" ry="1.3" fill="#ffe3b0" />
          ))}
          <path d="M-6 -12 L0 -17 L6 -12 L1.5 -10.5 L0 -13 L-1.5 -10.5Z" fill="#8fae86" />
          <path d="M-5 -9 C-6 -5 -4 -2 -3 0" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          {[[-4, -5], [3, -6], [6, -1], [-6, 0], [0, -2], [-2, 3], [3, 3], [-1, -9], [5, -10]].map(([a, b], i) => (
            <circle key={i} cx={a} cy={b} r="3.4" fill="#d1456b" stroke="#e8708c" strokeWidth=".6" />
          ))}
          <path d="M-5 -12 l5 -4 l5 4 l-5 1z" fill="#8fae86" />
        </>
      )}
    </g>
  );
}

function Wedge({
  i,
  prevGone,
  nextGone,
  hover,
  interactive,
  onTap,
}: {
  i: number;
  prevGone: boolean;
  nextGone: boolean;
  hover: boolean;
  interactive: boolean;
  onTap: (i: number) => void;
}) {
  const a0 = i * STEP;
  const a1 = a0 + STEP;
  const mid = a0 + STEP / 2;
  const front = i <= 3;
  const sideShade = 1 - 0.14 * Math.abs(Math.cos(rad(mid)));
  const showStart = prevGone && Math.cos(rad(a0)) < -0.01;
  const showEnd = nextGone && Math.cos(rad(a1)) > 0.01;
  const drips = [0, 1, 2].map((j) => ({
    a: a0 + (j + 0.5) * (STEP / 3),
    d: [15, 26, 19][(i + j) % 3],
  }));
  const berryPos = P(mid, 0.64, -4);
  const flake1 = P(mid - 10, 0.38, 0);
  const flake2 = P(mid + 11, 0.86, 0);

  return (
    <motion.g
      data-wedge={i}
      exit={{ y: 70, x: Math.cos(rad(mid)) * 36, opacity: 0, scale: 1.05, transition: { duration: 0.65, ease: "easeIn" } }}
      onClick={() => onTap(i)}
      style={{ cursor: interactive ? "pointer" : "default" }}
    >
      {showStart && LAYERS.map(([y0, y1, c], k) => <path key={"s" + k} d={faceD(a0, y0, y1)} fill={shade(c, 0.95)} stroke={shade(c, 0.95)} strokeWidth=".5" />)}
      {showEnd && LAYERS.map(([y0, y1, c], k) => <path key={"e" + k} d={faceD(a1, y0, y1)} fill={shade(c, 0.88)} stroke={shade(c, 0.88)} strokeWidth=".5" />)}

      {front && (
        <>
          <path d={bandD(a0, a1, 0, CH)} fill={shade(SIDE, sideShade)} stroke={shade(SIDE, sideShade)} strokeWidth=".6" />
          <path d={bandD(a0, a1, CH - 27, CH - 20)} fill={shade(GOLD, sideShade)} />
          <path d={bandD(a0, a1, CH - 26, CH - 25)} fill="#fff" opacity=".45" />
          <path d={bandD(a0, a1, 0, 9)} fill={shade(FROST, sideShade + 0.04)} stroke={shade(FROST, sideShade + 0.04)} strokeWidth=".6" />
          {drips.map((d, k) => (
            <path
              key={k}
              d={`M${s(P(d.a - 4.4, 1, -1))} L${s(P(d.a - 4.4, 1, d.d))} Q${s(P(d.a, 1, d.d + 11))} ${s(P(d.a + 4.4, 1, d.d))} L${s(P(d.a + 4.4, 1, -1))} Z`}
              fill={shade(FROST, sideShade + 0.04)}
            />
          ))}
        </>
      )}

      <path d={topD(a0, a1)} fill="url(#topG)" stroke={FROST} strokeWidth=".8" />
      {[0, 1, 2].map((j) => {
        const p = P(a0 + (j + 0.5) * (STEP / 3), 0.935, 0);
        return (
          <g key={j}>
            <ellipse cx={p.x} cy={p.y} rx="7" ry="3.8" fill="#fff" stroke="#f1d9db" strokeWidth=".8" />
            <ellipse cx={p.x - 1.5} cy={p.y - 0.8} rx="2.6" ry="1.1" fill="#fff" opacity=".9" />
          </g>
        );
      })}
      <Berry kind={i % 2} x={berryPos.x} y={berryPos.y} />
      {[flake1, flake2].map((f, k) => (
        <path key={k} d={`M${f.x} ${f.y - 3.2} l2.4 3.2 l-2.4 3.2 l-2.4 -3.2z`} fill="#e3be7f" opacity=".95" />
      ))}

      {hover && (
        <path d={topD(a0, a1)} fill="rgba(255,255,255,.32)" stroke="#c9a36a" strokeWidth="2.2" strokeDasharray="6 4" strokeLinejoin="round" style={{ pointerEvents: "none" }} />
      )}
    </motion.g>
  );
}

function Candle({ c, lit }: { c: (typeof CANDLES)[number]; lit: boolean }) {
  const pat = ["url(#stripeA)", "url(#stripeB)", "url(#stripeC)"][c.c];
  return (
    <g>
      <ellipse cx={c.x} cy={c.y + 1} rx="6.5" ry="2.6" fill="#7a3a4a" opacity=".2" />
      <rect x={c.x - 3.6} y={c.y - c.h} width="7.2" height={c.h} rx="2.4" fill={pat} stroke="#e8c9ce" strokeWidth=".5" />
      <rect x={c.x - 2.4} y={c.y - c.h + 1} width="1.6" height={c.h - 3} rx=".8" fill="#fff" opacity=".6" />
      <path d={`M${c.x} ${c.y - c.h} v-3.5`} stroke="#5a4038" strokeWidth="1" strokeLinecap="round" />
      <g transform={`translate(${c.x} ${c.y - c.h - 3})`}>
        <g className="flame-lean">
          <g className={lit ? "flame" : "flame-out"}>
            <circle cy="-12" r="19" fill="url(#flameGlow)" />
            <path d="M0 0 C5 -6 6.5 -15 0 -24 C-6.5 -15 -5 -6 0 0Z" fill="url(#flameG)" />
            <ellipse cx="0" cy="-7" rx="2" ry="5" fill="#fff6d8" />
          </g>
        </g>
        {!lit && (
          <path className="smoke" d="M0 -6 q5 -8 0 -16 t0 -16" stroke="#b9a8a5" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        )}
      </g>
    </g>
  );
}

function KnifeSvg() {
  return (
    <svg viewBox="0 0 44 200" className="h-[150px] w-auto md:h-[210px]" style={{ overflow: "visible", filter: "drop-shadow(0 10px 8px rgba(110,60,80,.28))" }}>
      <defs>
        <linearGradient id="bladeG" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#dfe3ea" />
          <stop offset=".45" stopColor="#ffffff" />
          <stop offset="1" stopColor="#bfc5ce" />
        </linearGradient>
        <linearGradient id="handleG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f8c3cc" />
          <stop offset=".5" stopColor="#e98ea1" />
          <stop offset="1" stopColor="#c9677f" />
        </linearGradient>
        <linearGradient id="goldK" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbeec8" />
          <stop offset=".5" stopColor="#d8b37a" />
          <stop offset="1" stopColor="#a97c45" />
        </linearGradient>
      </defs>
      <rect x="12" y="2" width="20" height="72" rx="10" fill="url(#handleG)" />
      <rect x="12" y="2" width="20" height="72" rx="10" fill="none" stroke="#fff" strokeOpacity=".55" />
      <rect x="11" y="18" width="22" height="3.5" rx="1.7" fill="url(#goldK)" />
      <rect x="11" y="56" width="22" height="3.5" rx="1.7" fill="url(#goldK)" />
      <g transform="translate(22 38) scale(.085)" fill="#fff9f4">
        <path d="M0,-20 C0,-70 -80,-70 -80,-20 C-80,25 -30,55 0,85 C30,55 80,25 80,-20 C80,-70 0,-70 0,-20 Z" />
      </g>
      <rect x="8" y="72" width="28" height="9" rx="3.5" fill="url(#goldK)" />
      <path d="M11 81 H33 V150 Q33 178 22 198 Q11 178 11 150 Z" fill="url(#bladeG)" stroke="#aeb4bf" strokeWidth=".6" />
      <path d="M16 86 V158" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".9" />
      <path d="M29 86 V150" stroke="#9ba2ad" strokeWidth=".8" opacity=".6" />
    </svg>
  );
}

function MiniSlice() {
  return (
    <svg width="46" height="44" viewBox="0 0 52 50" style={{ overflow: "visible" }}>
      <path d="M26 46 L5 7 A38 38 0 0 1 47 7 Z" fill="#f9cdd4" />
      <path d="M26 46 L5 7 A38 38 0 0 1 47 7 Z" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M26 40 L10 9 A32 32 0 0 1 42 9 Z" fill="#fffaf5" />
      <g transform="translate(26 20) scale(.9)">
        <path d="M0 -9 C7 -9 8 -2 0 6 C-8 -2 -7 -9 0 -9Z" fill="#e8445f" />
        <path d="M-4 -8 L0 -12 L4 -8 L0 -7Z" fill="#8fae86" />
      </g>
    </svg>
  );
}

function MicIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </svg>
  );
}

/* ---------------------------------- section ---------------------------------- */
export function CakeSection() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const knifeRef = useRef<HTMLDivElement>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const rafRef = useRef(0);
  const accRef = useRef(0);
  const outRef = useRef(0);
  const doneRef = useRef(false);
  const cutsRef = useRef(0);
  const timers = useRef<number[]>([]);

  const [lit, setLit] = useState([true, true, true, true, true]);
  const [allOut, setAllOut] = useState(false);
  const [candlesGone, setCandlesGone] = useState(false);
  const [mic, setMic] = useState<"idle" | "live" | "denied">("idle");
  const [removed, setRemoved] = useState<boolean[]>(Array(N).fill(false));
  const [served, setServed] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [nudge, setNudge] = useState(false);

  const kx = useMotionValue(0);
  const ky = useMotionValue(0);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  useEffect(() => {
    const t = timers.current;
    return () => {
      stopRef.current?.();
      cancelAnimationFrame(rafRef.current);
      t.forEach((x) => window.clearTimeout(x));
    };
  }, []);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    stopRef.current?.();
    stopRef.current = null;
    wrapRef.current?.style.setProperty("--blow", "0");
    if (barRef.current) barRef.current.style.transform = "scaleX(0)";
    setMic("idle");
    setAllOut(true);
    timers.current.push(window.setTimeout(() => setCandlesGone(true), 1900));
  }, []);

  const onLevel = useCallback(
    (lvl: number, dt: number) => {
      if (doneRef.current) return;
      wrapRef.current?.style.setProperty("--blow", lvl.toFixed(3));
      if (barRef.current) barRef.current.style.transform = `scaleX(${lvl.toFixed(3)})`;
      if (lvl > 0.12) {
        accRef.current += lvl * dt;
        const n = Math.min(5, Math.floor(accRef.current / 0.26));
        if (n > outRef.current) {
          for (let c = outRef.current; c < n; c++) audio.snuff();
          outRef.current = n;
          setLit((prev) => prev.map((v, idx) => (OUT_ORDER.indexOf(idx) < n ? false : v)));
        }
        if (n >= 5) finish();
      }
    },
    [finish]
  );

  const startMic = async () => {
    audio.click();
    const res = await startBlowDetector(onLevel);
    if ("error" in res) {
      setMic("denied");
      return;
    }
    stopRef.current = res.stop;
    setMic("live");
  };

  const tapBlow = () => {
    if (doneRef.current) return;
    audio.whoosh();
    const t0 = performance.now();
    let last = t0;
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - t0) / 1000;
      if (t < 2 && !doneRef.current) {
        onLevel(0.78 + 0.2 * Math.sin(t * 9), dt);
        rafRef.current = requestAnimationFrame(step);
      } else if (!doneRef.current) {
        onLevel(0, 0);
      }
    };
    rafRef.current = requestAnimationFrame(step);
  };

  /* ---- cutting ---- */
  const cut = (idx: number) => {
    if (removed[idx]) return;
    audio.cut();
    setRemoved((r) => r.map((v, j) => (j === idx ? true : v)));
    setServed((n) => n + 1);
    if (cutsRef.current === 0) {
      richConfetti();
      audio.birthday();
    } else {
      smallPop();
    }
    cutsRef.current++;
  };

  const wedgeAt = (x: number, y: number): number | null => {
    const els = document.elementsFromPoint(x, y);
    for (const el of els) {
      const w = (el as Element).closest?.("[data-wedge]");
      if (w) return Number(w.getAttribute("data-wedge"));
    }
    // forgiving fallback: anywhere over the cake counts
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = new DOMPoint(x, y).matrixTransform(m.inverse());
    const dx = (p.x - CX) / RX;
    const dy = (p.y - (CY + 24)) / (RY + 24);
    if (dx * dx + dy * dy > 1.35) return null;
    const ang = ((Math.atan2((p.y - CY - 20) / RY, dx) * 180) / Math.PI + 360) % 360;
    const present = removed.map((r, i) => (r ? -1 : i)).filter((i) => i >= 0);
    if (!present.length) return null;
    const mid = (i: number) => i * STEP + STEP / 2;
    const dist = (i: number) => {
      const d = Math.abs(mid(i) - ang) % 360;
      return d > 180 ? 360 - d : d;
    };
    return present.sort((a, b) => dist(a) - dist(b))[0];
  };

  const knifeTip = () => {
    const r = knifeRef.current?.getBoundingClientRect();
    if (!r) return null;
    return { x: r.left + r.width / 2, y: r.bottom - 6 };
  };

  const snapBack = () => {
    animate(kx, 0, { type: "spring", stiffness: 170, damping: 17 });
    animate(ky, 0, { type: "spring", stiffness: 170, damping: 17 });
  };

  const onKnifeDrag = () => {
    const t = knifeTip();
    if (!t) return;
    const w = wedgeAt(t.x, t.y);
    setHover((h) => (h === w ? h : w));
  };
  const onKnifeEnd = () => {
    const t = knifeTip();
    setHover(null);
    const w = t ? wedgeAt(t.x, t.y) : null;
    if (w !== null && !removed[w]) {
      animate(ky, ky.get() + 34, { duration: 0.12, ease: "easeIn" });
      later(() => {
        cut(w);
        snapBack();
      }, 130);
    } else {
      snapBack();
    }
  };

  const lockedKnifeNudge = () => {
    if (allOut) return;
    setNudge(true);
    later(() => setNudge(false), 1800);
  };

  const phase = !allOut ? 0 : served === 0 ? 1 : 2;
  const copy = [
    { t: "Make a wish", b: "take a deep breath, then blow out the candles" },
    { t: "Your wish is on its way", b: "now pick up the knife and cut the cake" },
    { t: "Happy Birthday!", b: "cut as many slices as you like" },
  ][phase];
  const gone = removed.every(Boolean);

  return (
    <section className="relative flex min-h-svh flex-col items-center px-4 pb-24 pt-24">
      <motion.header
        className="text-center"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-10%" }}
        transition={{ duration: 0.9 }}
      >
        <p className="text-[10px] font-light uppercase tracking-[0.55em] text-gold">chapter three</p>
        <AnimatePresence mode="wait">
          <motion.div key={phase} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.5 }}>
            <h2 className="font-serif mt-2 text-[clamp(2rem,6.5vw,3.2rem)] font-medium italic leading-none text-wine">{copy.t}</h2>
            <p className="mt-3 font-serif text-lg italic text-wine/60">{copy.b}</p>
          </motion.div>
        </AnimatePresence>
      </motion.header>

      <div className="relative mt-4 flex w-full max-w-[920px] flex-col items-center gap-2 md:flex-row md:justify-center md:gap-8">
        {/* cake */}
        <motion.div
          ref={wrapRef}
          className="relative w-full max-w-[470px] md:max-w-[540px]"
          style={{ ["--blow" as string]: 0 }}
          initial={{ opacity: 0, y: 40, scale: 0.94 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-10%" }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        >
          <svg ref={svgRef} viewBox="0 0 400 340" className="w-full overflow-visible">
            <defs>
              <radialGradient id="topG" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={RX} gradientTransform={`translate(${CX} ${CY}) scale(1 ${RY / RX}) translate(${-CX} ${-CY})`}>
                <stop offset="0" stopColor="#fffdfa" />
                <stop offset=".75" stopColor="#fff6f0" />
                <stop offset="1" stopColor="#fbe3e4" />
              </radialGradient>
              <radialGradient id="plateG" cx=".5" cy=".42" r=".7">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset=".8" stopColor="#f7ece8" />
                <stop offset="1" stopColor="#ecd9d2" />
              </radialGradient>
              <linearGradient id="berryG" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ff6f86" />
                <stop offset="1" stopColor="#c92a4c" />
              </linearGradient>
              <linearGradient id="flameG" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor="#ff8a4c" />
                <stop offset=".6" stopColor="#ffc04d" />
                <stop offset="1" stopColor="#fff0a8" />
              </linearGradient>
              <radialGradient id="flameGlow">
                <stop offset="0" stopColor="#ffd27a" stopOpacity=".7" />
                <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
              </radialGradient>
              <pattern id="stripeA" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                <rect width="8" height="8" fill="#fff" />
                <rect width="4" height="8" fill="#f4b6bf" />
              </pattern>
              <pattern id="stripeB" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                <rect width="8" height="8" fill="#fff" />
                <rect width="4" height="8" fill="#e9c98f" />
              </pattern>
              <pattern id="stripeC" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                <rect width="8" height="8" fill="#fff" />
                <rect width="4" height="8" fill="#e5798c" />
              </pattern>
              <filter id="blurC" x="-20%" y="-50%" width="140%" height="200%">
                <feGaussianBlur stdDeviation="7" />
              </filter>
            </defs>

            {/* plate */}
            <ellipse cx="200" cy="296" rx="176" ry="20" fill="#7a3a4a" opacity=".2" filter="url(#blurC)" />
            <ellipse cx="200" cy="252" rx="188" ry="60" fill="url(#plateG)" />
            <ellipse cx="200" cy="252" rx="188" ry="60" fill="none" stroke="#e9c98f" strokeOpacity=".8" />
            <ellipse cx="200" cy="254" rx="160" ry="49" fill="none" stroke="#ead9d0" />

            {/* crumbs where slices were */}
            {removed.map((r, i) =>
              r ? (
                <g key={"f" + i}>
                  <path d={topD(i * STEP, (i + 1) * STEP, CH)} fill="#f3e2da" opacity=".85" />
                  <path d={topD(i * STEP + 3, (i + 1) * STEP - 3, CH)} fill="#fbeee8" opacity=".7" transform="translate(0 -1)" />
                </g>
              ) : null
            )}

            <AnimatePresence>
              {BACK_TO_FRONT.filter((i) => !removed[i]).map((i) => (
                <Wedge
                  key={i}
                  i={i}
                  prevGone={removed[(i + N - 1) % N]}
                  nextGone={removed[(i + 1) % N]}
                  hover={hover === i}
                  interactive={allOut}
                  onTap={(w) => allOut && cut(w)}
                />
              ))}
            </AnimatePresence>

            {/* candles */}
            <g
              style={{
                opacity: candlesGone ? 0 : 1,
                transform: candlesGone ? "translateY(-18px)" : "none",
                transition: "opacity .9s ease, transform .9s ease",
                pointerEvents: "none",
              }}
            >
              {CANDLES.map((c, i) => (
                <Candle key={i} c={c} lit={lit[i]} />
              ))}
            </g>
          </svg>
        </motion.div>

        {/* knife */}
        <div className="relative z-20 flex w-full flex-col items-center md:w-[110px]">
          <motion.div
            ref={knifeRef}
            drag={allOut}
            dragMomentum={false}
            dragElastic={0}
            onDrag={onKnifeDrag}
            onDragEnd={onKnifeEnd}
            whileDrag={{ scale: 1.08 }}
            onTap={lockedKnifeNudge}
            style={{ x: kx, y: ky, touchAction: "none", opacity: allOut ? 1 : 0.55 }}
            animate={nudge ? { rotate: [0, -6, 6, -4, 4, 0] } : { rotate: 0 }}
            transition={{ duration: 0.5 }}
            className={`no-select relative z-30 ${allOut ? "cursor-grab active:cursor-grabbing" : "cursor-not-allowed"}`}
          >
            <div className={allOut && served === 0 ? "anim-bob" : ""}>
              <KnifeSvg />
            </div>
          </motion.div>
          <p className="mt-2 text-center text-[10px] font-light uppercase tracking-[0.4em] text-wine/50">
            {allOut ? (served === 0 ? "drag me to the cake" : "your knife") : "locked"}
          </p>
          <AnimatePresence>
            {nudge && !allOut && (
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="absolute -bottom-9 whitespace-nowrap font-serif text-base italic text-rosedeep"
              >
                blow the candles first ✦
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* controls */}
      <div className="mt-8 flex min-h-[110px] flex-col items-center gap-4 text-center">
        <AnimatePresence mode="wait">
          {!allOut && (
            <motion.div key="blow" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex flex-col items-center gap-3">
              {mic === "live" ? (
                <>
                  <p className="font-serif text-lg italic text-wine/70">now… blow into your mic, gently but long</p>
                  <div className="h-1.5 w-56 overflow-hidden rounded-full bg-wine/10">
                    <div ref={barRef} className="h-full w-full origin-left rounded-full bg-gradient-to-r from-gold to-rose" style={{ transform: "scaleX(0)" }} />
                  </div>
                  <button onClick={tapBlow} className="text-[11px] font-light uppercase tracking-[0.35em] text-wine/50 underline-offset-4 hover:underline">
                    or tap to blow
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={mic === "denied" ? tapBlow : startMic}
                    className="glass group inline-flex items-center gap-3 rounded-full px-7 py-3.5 text-[12px] font-light uppercase tracking-[0.32em] text-wine transition hover:bg-white/80"
                  >
                    <MicIcon className="text-rosedeep" />
                    {mic === "denied" ? "Tap to blow" : "Blow the candles"}
                  </button>
                  <p className="max-w-xs font-serif text-base italic text-wine/50">
                    {mic === "denied"
                      ? "couldn't reach your microphone — no worries, just tap!"
                      : "uses your microphone — blow into it like a real candle"}
                  </p>
                  {mic !== "denied" && (
                    <button onClick={tapBlow} className="text-[11px] font-light uppercase tracking-[0.35em] text-wine/45 underline-offset-4 hover:underline">
                      or tap to blow
                    </button>
                  )}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {allOut && (
          <div className="flex flex-col items-center gap-3">
            <div className="flex min-h-[48px] flex-wrap items-end justify-center gap-1.5">
              <AnimatePresence>
                {Array.from({ length: Math.min(served, 14) }).map((_, i) => (
                  <motion.div key={i} initial={{ opacity: 0, scale: 0, y: -26, rotate: -25 }} animate={{ opacity: 1, scale: 1, y: 0, rotate: (i % 3 - 1) * 6 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
                    <MiniSlice />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            {served > 0 && (
              <p className="font-serif text-lg italic text-wine/60">
                {served === 1 ? "one slice, made with love" : `${served} slices served — someone's hungry`}
              </p>
            )}
            {gone && (
              <button
                onClick={() => {
                  setRemoved(Array(N).fill(false));
                  audio.click();
                }}
                className="glass rounded-full px-6 py-3 text-[11px] font-light uppercase tracking-[0.35em] text-wine hover:bg-white/80"
              >
                bake another cake
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
