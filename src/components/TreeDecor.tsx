import { useEffect, useMemo, useState } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";
import { CONFIG } from "../config";
import type { Bulb, TreeData } from "../lib/tree";

function useTogetherCounter() {
  const [diff, setDiff] = useState({ years: 0, days: 0, hours: 0, mins: 0, secs: 0 });

  useEffect(() => {
    const start = new Date(CONFIG.journey.year || 2022, CONFIG.journey.month - 1, CONFIG.journey.day);
    const upd = () => {
      const now = new Date();
      let ms = now.getTime() - start.getTime();
      if (ms < 0) ms = 0;
      
      const years = Math.floor(ms / (1000 * 60 * 60 * 24 * 365.25));
      const days = Math.floor((ms % (1000 * 60 * 60 * 24 * 365.25)) / (1000 * 60 * 60 * 24));
      const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const mins = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((ms % (1000 * 60)) / 1000);
      
      setDiff({ years, days, hours, mins, secs });
    };
    upd();
    const id = setInterval(upd, 1000);
    return () => clearInterval(id);
  }, []);

  return diff;
}

type VB = TreeData["vb"];

function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/* soft boho arch + a pastel sun with fine gold rings, sitting behind the tree */
export function Backdrop({ vb, progress }: { vb: VB; progress: MotionValue<number> }) {
  const op = useTransform(progress, [0, 0.14], [0, 1]);
  const wide = vb.w > 700;
  const aw = wide ? 880 : 620;
  const r = aw / 2;
  const top = vb.baseY - vb.maxH - 62;
  const bottom = vb.baseY + 30;
  const arch = (rr: number, t: number) =>
    `M${vb.cx - rr} ${bottom} V${t + rr} A${rr} ${rr} 0 0 1 ${vb.cx + rr} ${t + rr} V${bottom} Z`;
  const sunR = Math.min(r * 0.56, 150);
  const sunY = top + Math.min(r * 0.92, 300);
  return (
    <motion.g style={{ opacity: op }}>
      <defs>
        <linearGradient id="archFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd9e0" stopOpacity=".6" />
          <stop offset=".6" stopColor="#ffeadf" stopOpacity=".38" />
          <stop offset="1" stopColor="#fff6ee" stopOpacity=".1" />
        </linearGradient>
        <radialGradient id="sunFill">
          <stop offset="0" stopColor="#ffd3bd" stopOpacity=".95" />
          <stop offset=".7" stopColor="#ffc6cf" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffc6cf" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={arch(r, top)} fill="url(#archFill)" />
      <path d={arch(r, top)} fill="none" stroke="#d9b77a" strokeOpacity=".55" strokeWidth="1.3" />
      <path d={arch(r - 14, top + 14)} fill="none" stroke="#d9b77a" strokeOpacity=".35" strokeWidth=".9" strokeDasharray="1.5 6" strokeLinecap="round" />
      <circle cx={vb.cx} cy={sunY} r={sunR * 1.25} fill="url(#sunFill)" />
      <circle cx={vb.cx} cy={sunY} r={sunR} fill="#ffd9c8" fillOpacity=".5" />
      <circle cx={vb.cx} cy={sunY} r={sunR * 1.22} fill="none" stroke="#d9b77a" strokeOpacity=".4" strokeWidth=".9" strokeDasharray="2 7" strokeLinecap="round" />
      <circle cx={vb.cx} cy={sunY} r={sunR * 1.42} fill="none" stroke="#d9b77a" strokeOpacity=".22" strokeWidth=".8" />
      {[
        [-0.82, -0.2, 7],
        [0.78, -0.45, 9],
        [-0.55, 0.45, 5],
        [0.62, 0.38, 6],
        [0.1, -1.18, 8],
      ].map(([dx, dy, sz], i) => (
        <path
          key={i}
          className="anim-twinkle svg-box"
          style={{ animationDelay: `${i * 0.7}s` }}
          d={`M${vb.cx + dx * r} ${sunY + dy * r - sz} L${vb.cx + dx * r + sz * 0.28} ${sunY + dy * r - sz * 0.28} L${vb.cx + dx * r + sz} ${sunY + dy * r} L${vb.cx + dx * r + sz * 0.28} ${sunY + dy * r + sz * 0.28} L${vb.cx + dx * r} ${sunY + dy * r + sz} L${vb.cx + dx * r - sz * 0.28} ${sunY + dy * r + sz * 0.28} L${vb.cx + dx * r - sz} ${sunY + dy * r} L${vb.cx + dx * r - sz * 0.28} ${sunY + dy * r - sz * 0.28}Z`}
          fill="#d9b77a"
        />
      ))}
    </motion.g>
  );
}

/* layered pastel hills, grass and tiny flowers at the foot of the tree */
export function Hills({ vb, progress }: { vb: VB; progress: MotionValue<number> }) {
  const op = useTransform(progress, [0, 0.1], [0, 1]);
  const bloomOp = useTransform(progress, [0.05, 0.32], [0, 1]);
  const hillTop = (x: number) => {
    const rx = vb.w * 0.62;
    const dx = (x - vb.cx) / rx;
    if (Math.abs(dx) >= 1) return null;
    return vb.baseY + 74 - 80 * Math.sqrt(1 - dx * dx);
  };
  const { flowers, tufts } = useMemo(() => {
    const rng = seeded(7);
    const fl: { x: number; y: number; h: number; c: string; delay: number }[] = [];
    const tf: { x: number; y: number; s: number }[] = [];
    const palette = ["#f4b6bf", "#ffffff", "#f1d7ad", "#e5798c", "#d9c6ec"];
    const n = vb.w > 700 ? 26 : 15;
    for (let i = 0; i < n; i++) {
      const x = vb.cx + (rng() - 0.5) * vb.w * 0.86;
      const y = hillTop(x);
      if (y === null || Math.abs(x - vb.cx) < 26) continue;
      fl.push({ x, y: y + 2, h: 16 + rng() * 20, c: palette[Math.floor(rng() * palette.length)], delay: rng() * 3 });
    }
    for (let i = 0; i < n * 1.5; i++) {
      const x = vb.cx + (rng() - 0.5) * vb.w * 0.92;
      const y = hillTop(x);
      if (y === null || Math.abs(x - vb.cx) < 20) continue;
      tf.push({ x, y: y + 3, s: 0.7 + rng() * 0.7 });
    }
    return { flowers: fl, tufts: tf };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vb.w, vb.cx, vb.baseY]);

  return (
    <g>
      <motion.g style={{ opacity: op }}>
        <ellipse cx={vb.cx - vb.w * 0.3} cy={vb.baseY + 82} rx={vb.w * 0.56} ry={92} fill="#dbe7cf" fillOpacity=".85" />
        <ellipse cx={vb.cx + vb.w * 0.33} cy={vb.baseY + 90} rx={vb.w * 0.5} ry={90} fill="#f3e6cf" fillOpacity=".9" />
        <ellipse cx={vb.cx} cy={vb.baseY + 74} rx={vb.w * 0.62} ry={80} fill="#e5eed8" />
        <ellipse cx={vb.cx} cy={vb.baseY + 74} rx={vb.w * 0.62} ry={80} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" />
      </motion.g>
      <motion.g style={{ opacity: bloomOp }}>
        {tufts.map((t, i) => (
          <path
            key={i}
            transform={`translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) scale(${t.s.toFixed(2)})`}
            d="M0 0 q-3 -10 -7 -14 M0 0 q0 -13 1 -19 M0 0 q3 -10 8 -13"
            stroke="#a9c29a"
            strokeWidth="1.5"
            fill="none"
            strokeLinecap="round"
          />
        ))}
        {flowers.map((fl, i) => (
          <g key={i} transform={`translate(${fl.x.toFixed(1)} ${fl.y.toFixed(1)})`}>
            <g className="sway" style={{ transformOrigin: "0px 0px", animationDelay: `${fl.delay}s` }}>
              <path d={`M0 0 q2 ${-fl.h * 0.5} 0 ${-fl.h}`} stroke="#9bb98a" strokeWidth="1.5" fill="none" strokeLinecap="round" />
              <g transform={`translate(0 ${-fl.h})`}>
                {[0, 72, 144, 216, 288].map((a) => (
                  <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 4.4} cy={Math.sin((a * Math.PI) / 180) * 4.4} r="3.4" fill={fl.c} stroke="#fff" strokeOpacity=".7" strokeWidth=".6" />
                ))}
                <circle r="2.3" fill="#e9c98f" />
              </g>
            </g>
          </g>
        ))}
      </motion.g>
    </g>
  );
}

/* a tiny signpost for the day it all began */
export function Sign({ vb, progress }: { vb: VB; progress: MotionValue<number> }) {
  const op = useTransform(progress, [0.02, 0.08], [0, 1]);
  const t = useTogetherCounter();
  const sx = vb.cx + vb.signDx;
  const sy = vb.baseY + 6;
  // keep the counter pill fully on-screen: sit it to the right of the sign on
  // wide screens, but tuck it just left of the sign on narrow phones.
  const wide = vb.w > 700;
  const pillX = wide ? 90 : -218;
  const pillY = wide ? -92 : -150;

  return (
    <g transform={`translate(${sx} ${sy})`}>
      <motion.g style={{ opacity: op }}>
        <ellipse cx="0" cy="4" rx="22" ry="5" fill="#7a5a4a" opacity=".18" />
        <rect x="-3" y="-34" width="6" height="40" rx="2.5" fill="#a07a62" />
        <g transform="rotate(-3 0 -58)">
          <rect x="-56" y="-84" width="112" height="52" rx="8" fill="#fffaf2" stroke="#d9b77a" strokeWidth="1.3" />
          <rect x="-51" y="-79" width="102" height="42" rx="5" fill="none" stroke="#d9b77a" strokeOpacity=".5" strokeWidth=".8" strokeDasharray="2 3" />
          <text x="0" y="-60" textAnchor="middle" fontSize="22" fill="#c2476a" style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontWeight: 600 }}>
            {CONFIG.journey.label}
          </text>
          <text x="0" y="-45" textAnchor="middle" fontSize="9.5" letterSpacing="1.5" fill="#8a6a5a" style={{ fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
            {CONFIG.journey.caption}
          </text>
          <g transform="translate(40 -76) scale(.06)">
            <path d="M0,-20 C0,-70 -80,-70 -80,-20 C-80,25 -30,55 0,85 C30,55 80,25 80,-20 C80,-70 0,-70 0,-20 Z" fill="#e5798c" />
          </g>
        </g>

        {/* Live counter — far to the right of the sign, on a soft pill so it stays readable */}
        <foreignObject x={pillX} y={pillY} width={230} height={44}>
          <div className="flex justify-start items-center">
            <div
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] shadow-sm"
              style={{
                background: "rgba(255,250,242,0.92)",
                border: "1px solid rgba(217,183,122,0.6)",
                backdropFilter: "blur(2px)",
              }}
            >
              <span className="font-serif italic text-wine/70">together for</span>
              <span className="font-medium not-italic tabular-nums text-rosedeep">
                {t.years > 0 && `${t.years}y `}
                {t.days}d {t.hours}h {t.mins}m {t.secs}s
              </span>
              <span className="text-rosedeep">♥</span>
            </div>
          </div>
        </foreignObject>
      </motion.g>
    </g>
  );
}

/* two lovebirds on the highest twig */
function Bird({ flip, body, belly }: { flip?: boolean; body: string; belly: string }) {
  return (
    <g transform={flip ? "scale(-1 1)" : undefined}>
      <path d="M-8 1 L-21 -4 L-19 3 L-22 7 L-8 5Z" fill={body} />
      <ellipse cx="0" cy="0" rx="10.5" ry="7.4" fill={body} />
      <ellipse cx="1.5" cy="2.6" rx="7.2" ry="4.2" fill={belly} />
      <circle cx="8.5" cy="-5.2" r="5.2" fill={body} />
      <path d="M12.6 -6.4 L18.4 -4.4 L12.8 -2.8Z" fill="#e9b25f" />
      <circle cx="10" cy="-6.2" r="1.1" fill="#4a2230" />
      <path d="M-4 -2 C-1 -8 7 -6 8 1 C4 3 -1 3 -4 -2Z" fill="#fff" fillOpacity=".35" />
      <path d="M-1 7 v5 M4 7 v5" stroke="#b98a55" strokeWidth="1.2" strokeLinecap="round" />
    </g>
  );
}
export function Birds({ bird, progress }: { bird: NonNullable<TreeData["bird"]>; progress: MotionValue<number> }) {
  const op = useTransform(progress, (p) => clamp01((p - bird.t) / 0.03));
  const y = useTransform(progress, (p) => (1 - clamp01((p - bird.t) / 0.05)) * -26);
  return (
    <g transform={`translate(${bird.x.toFixed(1)} ${(bird.y - 12).toFixed(1)})`}>
      <motion.g style={{ opacity: op, y }}>
        <g transform="translate(-16 0)">
          <Bird body="#f4b6bf" belly="#fff4ee" />
        </g>
        <g transform="translate(18 -1)">
          <Bird flip body="#d9c6ec" belly="#fff4ee" />
        </g>
        <g className="anim-bob">
          <path transform="translate(1 -30) scale(.1)" d="M0,-20 C0,-70 -80,-70 -80,-20 C-80,25 -30,55 0,85 C30,55 80,25 80,-20 C80,-70 0,-70 0,-20 Z" fill="#e5798c" />
        </g>
      </motion.g>
    </g>
  );
}

/* little fairy lights hanging from the twigs */
function BulbEl({ b, progress }: { b: Bulb; progress: MotionValue<number> }) {
  const op = useTransform(progress, (p) => clamp01((p - b.t) / 0.025));
  return (
    <motion.g style={{ opacity: op }}>
      <line x1={b.x} y1={b.y} x2={b.x} y2={b.y + b.len} stroke="#b88a5e" strokeWidth=".9" />
      <g className="anim-twinkle svg-box" style={{ animationDelay: `${b.delay}s`, animationDuration: "3.4s" }}>
        <circle cx={b.x} cy={b.y + b.len + 4} r="11" fill="url(#bulbGlow)" />
      </g>
      <circle cx={b.x} cy={b.y + b.len + 4} r="3.1" fill="#fff0bf" stroke="#e3be7f" strokeWidth=".9" />
    </motion.g>
  );
}
export function Bulbs({ bulbs, progress }: { bulbs: Bulb[]; progress: MotionValue<number> }) {
  return (
    <g>
      <defs>
        <radialGradient id="bulbGlow">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity=".95" />
          <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
      </defs>
      {bulbs.map((b, i) => (
        <BulbEl key={i} b={b} progress={progress} />
      ))}
    </g>
  );
}

/* ---------- HTML overlays: butterflies + fireflies ---------- */
function Butterfly({ color, color2, className, style }: { color: string; color2: string; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`absolute ${className ?? ""}`} style={style}>
      <svg width="34" height="28" viewBox="-17 -14 34 28" style={{ overflow: "visible" }}>
        <g className="wing" style={{ transformOrigin: "0px 0px" }}>
          <path d="M0 0 C-4 -12 -16 -13 -15 -5 C-14 1 -7 2 0 0Z" fill={color} />
          <path d="M0 0 C-3 8 -11 12 -11 6 C-11 2 -6 1 0 0Z" fill={color2} />
        </g>
        <g className="wing" style={{ transformOrigin: "0px 0px", transform: "scaleX(-1)" }}>
          <path d="M0 0 C-4 -12 -16 -13 -15 -5 C-14 1 -7 2 0 0Z" fill={color} />
          <path d="M0 0 C-3 8 -11 12 -11 6 C-11 2 -6 1 0 0Z" fill={color2} />
        </g>
        <path d="M0 -3 v8" stroke="#6b4a44" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function Butterflies({ progress }: { progress: MotionValue<number> }) {
  const op = useTransform(progress, [0.3, 0.45], [0, 1]);
  return (
    <motion.div className="pointer-events-none absolute inset-0 z-[2]" style={{ opacity: op }} aria-hidden>
      <div className="absolute left-[10%] top-[58%]" style={{ animation: "flutterA 17s ease-in-out infinite" }}>
        <Butterfly color="#f4b6bf" color2="#e5798c" />
      </div>
      <div className="absolute right-[12%] top-[46%]" style={{ animation: "flutterB 21s ease-in-out infinite" }}>
        <Butterfly color="#d9c6ec" color2="#b79bd8" />
      </div>
      <div className="absolute left-[34%] top-[70%]" style={{ animation: "flutterA 25s ease-in-out -8s infinite" }}>
        <Butterfly color="#f6dfa6" color2="#e3be7f" />
      </div>
    </motion.div>
  );
}

export function Fireflies({ progress }: { progress: MotionValue<number> }) {
  const op = useTransform(progress, [0.08, 0.3], [0, 1]);
  const items = useMemo(() => {
    const r = seeded(21);
    return Array.from({ length: 16 }, (_, i) => ({
      id: i,
      left: 6 + r() * 88,
      top: 34 + r() * 58,
      d: 5 + r() * 6,
      delay: r() * 6,
      s: 3 + r() * 3,
    }));
  }, []);
  return (
    <motion.div className="pointer-events-none absolute inset-0 z-[2]" style={{ opacity: op }} aria-hidden>
      {items.map((f) => (
        <span
          key={f.id}
          className="absolute rounded-full"
          style={{
            left: `${f.left}%`,
            top: `${f.top}%`,
            width: f.s,
            height: f.s,
            background: "#ffe39a",
            boxShadow: "0 0 10px 3px rgba(255,214,120,.75)",
            animation: `firefly ${f.d}s ease-in-out ${f.delay}s infinite`,
          }}
        />
      ))}
    </motion.div>
  );
}
