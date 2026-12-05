import { useEffect, useRef, useState } from "react";
import { motion, useAnimationControls } from "framer-motion";
import { audio } from "../lib/audio";
import { CONFIG } from "../config";
import { heartBurst, sparkleTap } from "../lib/confetti";

export const HEART_PATH =
  "M0,-20 C0,-70 -80,-70 -80,-20 C-80,25 -30,55 0,85 C30,55 80,25 80,-20 C80,-70 0,-70 0,-20 Z";

const W = 400;
const H = 720;
const APEX = 474; // where the bow's grip sits
const REST_Y = 560; // string at rest
const MAX_PULL = 128;
const L = 156; // arrow length
const HEART = { x: 200, y: 192 };

const SHOTS = [
  { tip: { x: 236, y: 124 }, rot: 15 },
  { tip: { x: 164, y: 120 }, rot: -14 },
  { tip: { x: 200, y: 110 }, rot: 1 },
].map((s) => {
  const r = (s.rot * Math.PI) / 180;
  return { ...s, nock: { x: s.tip.x - Math.sin(r) * L, y: s.tip.y + Math.cos(r) * L } };
});

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function Arrow({ x, y, rot, wobble }: { x: number; y: number; rot: number; wobble?: boolean }) {
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)})`}>
      <g className={wobble ? "arrow-wobble" : undefined} style={{ transformOrigin: "0px -90px" }}>
        <line x1="0" y1="-8" x2="0" y2={-(L - 14)} stroke="#b88a5e" strokeWidth="3" strokeLinecap="round" />
        <line x1="-0.6" y1="-10" x2="-0.6" y2={-(L - 18)} stroke="#f3dcb2" strokeWidth="0.9" strokeLinecap="round" opacity=".8" />
        <path d={`M0 ${-L} L7.5 ${-(L - 23)} L0 ${-(L - 18)} L-7.5 ${-(L - 23)} Z`} fill="url(#gold)" stroke="#a97c45" strokeWidth=".6" strokeLinejoin="round" />
        <path d={`M0 ${-L + 2} L0 ${-(L - 17)}`} stroke="#fff" strokeOpacity=".7" strokeWidth=".8" />
        <path d="M0 -5 C-11 -8 -12 -26 -9.5 -40 L0 -25 Z" fill="#f4b6bf" />
        <path d="M0 -5 C11 -8 12 -26 9.5 -40 L0 -25 Z" fill="#e5798c" />
        <path d="M0 -11 C-5 -15 -5 -30 -3.5 -42 L0 -32 Z" fill="#fbd9de" opacity=".9" />
        <circle cx="0" cy="-3" r="2.6" fill="#c9a36a" />
      </g>
    </g>
  );
}

export function ArcheryScene({ onDone }: { onDone: () => void }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [pull, setPull] = useState(0);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [flight, setFlight] = useState<{ x: number; y: number; rot: number } | null>(null);
  const [stuck, setStuck] = useState<{ id: number; x: number; y: number; rot: number }[]>([]);
  const [impacts, setImpacts] = useState<{ id: number; x: number; y: number }[]>([]);
  const [phase, setPhase] = useState<"aim" | "fly" | "pop">("aim");
  const heartCtl = useAnimationControls();
  const start = useRef<{ x: number; y: number } | null>(null);
  const shots = useRef(0);
  const raf = useRef(0);
  const timers = useRef<number[]>([]);
  const pullRef = useRef(0);
  const dxRef = useRef(0);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  useEffect(() => {
    const t = timers.current;
    return () => {
      cancelAnimationFrame(raf.current);
      t.forEach((x) => window.clearTimeout(x));
    };
  }, []);

  const toSvg = (cx: number, cy: number) => {
    const m = svgRef.current?.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  const toScreen = (x: number, y: number) => {
    const m = svgRef.current?.getScreenCTM();
    if (!m) return { x: window.innerWidth / 2, y: window.innerHeight / 3 };
    const p = new DOMPoint(x, y).matrixTransform(m);
    return { x: p.x, y: p.y };
  };

  const setPullBoth = (p: number, d: number) => {
    pullRef.current = p;
    dxRef.current = d;
    setPull(p);
    setDx(d);
  };

  const onDown = (e: React.PointerEvent) => {
    if (phase !== "aim") return;
    svgRef.current?.setPointerCapture(e.pointerId);
    start.current = toSvg(e.clientX, e.clientY);
    setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current || phase !== "aim") return;
    const c = toSvg(e.clientX, e.clientY);
    setPullBoth(clamp(c.y - start.current.y, 0, MAX_PULL), clamp(c.x - start.current.x, -70, 70));
  };
  const onUp = () => {
    if (!start.current) return;
    start.current = null;
    setDragging(false);
    const p = pullRef.current;
    const d = dxRef.current;
    if (p < 8 && Math.abs(d) < 8) {
      autoShot();
    } else if (p < 26) {
      setPullBoth(0, 0);
    } else {
      release(p, d);
    }
  };

  const autoShot = () => {
    if (phase !== "aim") return;
    const t0 = performance.now();
    setDragging(true);
    const step = (now: number) => {
      const t = clamp((now - t0) / 420, 0, 1);
      const e = 1 - Math.pow(1 - t, 3);
      setPullBoth(105 * e, 0);
      if (t < 1) raf.current = requestAnimationFrame(step);
      else {
        setDragging(false);
        later(() => release(105, 0), 90);
      }
    };
    raf.current = requestAnimationFrame(step);
  };

  const release = (p: number, d: number) => {
    const k = shots.current;
    const target = SHOTS[k];
    if (!target) return;
    setPhase("fly");
    const S = { x: 200 + d * 0.5, y: REST_Y + p };
    const rotS = (Math.atan2(200 - S.x, -(APEX - S.y)) * 180) / Math.PI;
    setPullBoth(0, 0);
    audio.twang(p / MAX_PULL);
    const dur = 470 - (p / MAX_PULL) * 150;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = clamp((now - t0) / dur, 0, 1);
      const e = Math.pow(t, 1.7);
      const q = clamp(t * 2.2, 0, 1);
      const rot = rotS + (target.rot - rotS) * (1 - Math.pow(1 - q, 2));
      setFlight({
        x: S.x + (target.nock.x - S.x) * e,
        y: S.y + (target.nock.y - S.y) * e,
        rot,
      });
      if (t < 1) raf.current = requestAnimationFrame(step);
      else land(k);
    };
    raf.current = requestAnimationFrame(step);
  };

  const land = (k: number) => {
    const target = SHOTS[k];
    setFlight(null);
    setStuck((s) => [...s, { id: k, x: target.nock.x, y: target.nock.y, rot: target.rot }]);
    shots.current = k + 1;
    audio.thud();
    heartCtl.start({ scale: [1, 1.15, 0.96, 1.03, 1], transition: { duration: 0.55 } });
    const id = Date.now();
    setImpacts((arr) => [...arr, { id, x: target.tip.x - Math.sin((target.rot * Math.PI) / 180) * 70, y: HEART.y + 14 }]);
    later(() => setImpacts((arr) => arr.filter((i) => i.id !== id)), 900);
    const sp = toScreen(HEART.x, HEART.y);
    sparkleTap(sp.x, sp.y);
    sparkleTap(sp.x + 20, sp.y - 20);

    if (k + 1 >= SHOTS.length) {
      later(pop, 750);
    } else {
      later(() => setPhase("aim"), 480);
    }
  };

  const pop = () => {
    setPhase("pop");
    audio.pop();
    const sp = toScreen(HEART.x, HEART.y);
    heartBurst(sp.x, sp.y);
    heartCtl.start({ scale: [1, 0.9, 1.45, 1.32], transition: { duration: 0.9, times: [0, 0.25, 0.6, 1] } });
    later(onDone, 1500);
  };

  const hits = stuck.length;
  const popping = phase === "pop";

  // bow geometry
  const tipY = REST_Y + pull * 0.16;
  const tipDx = pull * 0.1;
  const left = { x: 64 + tipDx, y: tipY };
  const right = { x: 336 - tipDx, y: tipY };
  const ctrlY = APEX * 2 - tipY;
  const nock = { x: 200 + dx * 0.5, y: REST_Y + pull };
  const nockRot = (Math.atan2(200 - nock.x, -(APEX - nock.y)) * 180) / Math.PI;
  const showNocked = phase === "aim" && hits < SHOTS.length;

  return (
    <div className="absolute inset-0 select-none" style={{ touchAction: "none" }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full cursor-grab touch-none overflow-visible active:cursor-grabbing"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <defs>
          <linearGradient id="heartFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffb0c0" />
            <stop offset=".5" stopColor="#ec6a85" />
            <stop offset="1" stopColor="#c2395c" />
          </linearGradient>
          <radialGradient id="heartGlow">
            <stop offset="0" stopColor="#ff9fb4" stopOpacity=".9" />
            <stop offset=".5" stopColor="#ffb7c5" stopOpacity=".35" />
            <stop offset="1" stopColor="#ffd5de" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f7e3b5" />
            <stop offset=".5" stopColor="#d4ac6e" />
            <stop offset="1" stopColor="#a97c45" />
          </linearGradient>
          <linearGradient id="bowGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#b98a55" />
            <stop offset=".5" stopColor="#f0d39a" />
            <stop offset="1" stopColor="#b98a55" />
          </linearGradient>
          <linearGradient id="leather" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f4b6bf" />
            <stop offset="1" stopColor="#d9707f" />
          </linearGradient>
        </defs>

        {/* everything except the heart fades out when it pops */}
        <g style={{ opacity: popping ? 0 : 1, transition: "opacity .9s ease .2s" }}>
          <text x="200" y="46" textAnchor="middle" fontSize="11" letterSpacing="7" fill="#c9a36a" className="font-sans" fontWeight="300">
            {`FOR ${CONFIG.name.toUpperCase()}`}
          </text>
        </g>

        {/* heart glow grows with every hit */}
        <circle
          cx={HEART.x}
          cy={HEART.y + 12}
          r={110 + hits * 18 + (popping ? 90 : 0)}
          fill="url(#heartGlow)"
          opacity={popping ? 1 : 0.25 + hits * 0.22}
          style={{ transition: "all 0.8s ease" }}
        />

        {/* heart */}
        <motion.g animate={heartCtl} style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}>
          <g className={popping ? undefined : "heartbeat"}>
            <g transform={`translate(${HEART.x} ${HEART.y}) scale(0.9)`}>
              <path d={HEART_PATH} fill="url(#heartFill)" stroke="#fff" strokeOpacity=".75" strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M-58 -34 C-62 -50 -42 -56 -30 -46" stroke="#fff" strokeOpacity=".65" strokeWidth="6" strokeLinecap="round" fill="none" />
              <circle cx="-66" cy="-18" r="3.4" fill="#fff" fillOpacity=".6" />
            </g>
          </g>
        </motion.g>

        {/* arrows stuck through the heart */}
        <g style={{ opacity: popping ? 0 : 1, transform: popping ? "translateY(70px)" : "none", transition: "all 1s ease .1s" }}>
          {stuck.map((a) => (
            <Arrow key={a.id} x={a.x} y={a.y} rot={a.rot} wobble />
          ))}
        </g>

        {impacts.map((i) => (
          <g key={i.id} transform={`translate(${i.x} ${i.y})`}>
            <circle className="impact-ring" r="26" fill="none" stroke="#fff" strokeWidth="2.5" />
            <circle className="impact-ring" r="40" fill="none" stroke="#e9c98f" strokeWidth="1.5" style={{ animationDelay: ".08s" }} />
          </g>
        ))}

        {flight && <Arrow x={flight.x} y={flight.y} rot={flight.rot} />}

        {/* bow */}
        <g style={{ opacity: popping ? 0 : 1, transition: "opacity .8s ease" }}>
          <path d={`M${left.x} ${left.y} Q200 ${ctrlY} ${right.x} ${right.y}`} fill="none" stroke="url(#bowGrad)" strokeWidth="7" strokeLinecap="round" />
          <path d={`M${left.x} ${left.y} Q200 ${ctrlY + 6} ${right.x} ${right.y}`} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.4" strokeLinecap="round" transform="translate(0 -1.5)" />
          <circle cx={left.x} cy={left.y} r="5" fill="url(#gold)" />
          <circle cx={right.x} cy={right.y} r="5" fill="url(#gold)" />
          <rect x="178" y={APEX - 7} width="44" height="14" rx="7" fill="url(#leather)" stroke="#fff" strokeOpacity=".6" />
          <path d={`M188 ${APEX - 7} v14 M200 ${APEX - 7} v14 M212 ${APEX - 7} v14`} stroke="#fff" strokeOpacity=".55" strokeWidth="1" />
          <path d={`M${left.x} ${left.y} L${nock.x} ${nock.y} L${right.x} ${right.y}`} fill="none" stroke="#7a5a4a" strokeOpacity=".75" strokeWidth="1.3" strokeLinejoin="round" />
        </g>

        <motion.g
          initial={false}
          animate={{ opacity: showNocked ? 1 : 0 }}
          transition={{ duration: showNocked ? 0.35 : 0.05 }}
        >
          <Arrow x={nock.x} y={nock.y} rot={nockRot} />
        </motion.g>

        {/* hint + counter */}
        <g style={{ opacity: popping ? 0 : 1, transition: "opacity .6s ease" }}>
          <g style={{ opacity: dragging || phase !== "aim" ? 0 : 1, transition: "opacity .4s ease" }}>
            <text x="200" y="312" textAnchor="middle" fontSize="23" fill="#4a2230" fillOpacity=".78" className="font-serif" fontStyle="italic">
              {hits === 0 ? "pull the string & let it fly" : `${SHOTS.length - hits} more to go…`}
            </text>
            <g className="anim-bob" transform="translate(200 338)">
              <path d="M-7 -3 L0 4 L7 -3" fill="none" stroke="#c9a36a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
          <g transform="translate(200 368)">
            {SHOTS.map((_, i) => (
              <g key={i} transform={`translate(${(i - (SHOTS.length - 1) / 2) * 30} 0) scale(.13)`}>
                <path
                  d={HEART_PATH}
                  fill={i < hits ? "#e5798c" : "none"}
                  stroke={i < hits ? "#e5798c" : "#c9a36a"}
                  strokeWidth="9"
                  strokeLinejoin="round"
                  style={{ transition: "fill .4s" }}
                />
              </g>
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
}
