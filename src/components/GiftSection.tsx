import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, animate, cubicBezier, motion, useMotionValue, useTransform } from "framer-motion";
import { CONFIG } from "../config";
import { useSectionScroll } from "../hooks/useScrollProgress";
import { audio } from "../lib/audio";
import { goldPuff } from "../lib/confetti";

type Phase = "locked" | "snap" | "turn" | "unlock" | "lid" | "open";
const ORDER: Phase[] = ["locked", "snap", "turn", "unlock", "lid", "open"];

const BOX_W = 300;

/* ------------------------------- little drawings ------------------------------- */
function Brownie({ berry = false, drizzle = false }: { berry?: boolean; drizzle?: boolean }) {
  return (
    <svg width="88" height="64" viewBox="0 0 88 64" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="brTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#82503f" />
          <stop offset="1" stopColor="#573128" />
        </linearGradient>
        <linearGradient id="brSide" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#47271f" />
          <stop offset="1" stopColor="#331b17" />
        </linearGradient>
      </defs>
      <path d="M6 24 H82 V50 Q82 57 75 57 H13 Q6 57 6 50 Z" fill="url(#brSide)" />
      <path d="M6 24 Q6 8 20 8 H68 Q82 8 82 24 Z" fill="url(#brTop)" />
      <path d="M6 24 H82" stroke="#2a1512" strokeOpacity=".4" />
      <path d="M16 15 q8 5 15 0 M46 19 q7 -5 14 1 M25 21 l10 2 M62 13 l8 3" stroke="#b98a75" strokeOpacity=".55" strokeWidth="1" fill="none" strokeLinecap="round" />
      <path d="M14 33 h60 M14 42 h50" stroke="#fff" strokeOpacity=".05" />
      {[[22, 12], [40, 14], [58, 11], [71, 17], [32, 20], [50, 21]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.1" fill="#fff4e8" opacity=".7" />
      ))}
      {drizzle && (
        <path d="M14 12 q6 6 12 0 t12 0 t12 0 t12 0 t12 0" stroke="#f9d9de" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity=".95" transform="translate(2 4)" />
      )}
      {berry && (
        <g transform="translate(44 6)">
          <circle r="9" cy="-4" fill="#d1456b" />
          {[[-4, -7], [2, -8], [5, -3], [-5, -2], [0, -3], [-1, 0]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.6" fill="#e86a88" />
          ))}
          <path d="M-5 -12 l5 -4 l5 4 l-5 1z" fill="#8fae86" />
        </g>
      )}
      <path d="M72 38 l2 -2 l2 2 l-2 2z" fill="#e9c98f" opacity=".9" />
    </svg>
  );
}

function BowDeco() {
  return (
    <svg width="132" height="78" viewBox="0 0 130 74" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="rib" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e3b3" />
          <stop offset=".5" stopColor="#d8b37a" />
          <stop offset="1" stopColor="#b98a55" />
        </linearGradient>
      </defs>
      <path d="M66 40 C42 2 4 4 7 30 C10 56 46 50 66 40Z" fill="url(#rib)" />
      <path d="M64 40 C88 2 126 4 123 30 C120 56 84 50 64 40Z" fill="url(#rib)" />
      <path d="M62 40 C44 16 22 14 20 28 C20 40 44 44 62 40Z" fill="#fff" opacity=".18" />
      <path d="M68 40 C86 16 108 14 110 28 C110 40 86 44 68 40Z" fill="#fff" opacity=".18" />
      <path d="M60 46 L38 74 L56 68 L63 52Z" fill="url(#rib)" />
      <path d="M70 46 L92 74 L74 68 L67 52Z" fill="url(#rib)" />
      <ellipse cx="65" cy="42" rx="11" ry="10" fill="#c89a62" />
      <ellipse cx="63" cy="39" rx="5" ry="4" fill="#f6e3b3" opacity=".6" />
    </svg>
  );
}

function KeyDeco() {
  return (
    <svg width="52" height="132" viewBox="0 0 52 132" style={{ overflow: "visible", filter: "drop-shadow(0 8px 10px rgba(120,80,40,.35))" }}>
      <defs>
        <linearGradient id="keyG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbeec8" />
          <stop offset=".45" stopColor="#dcb67a" />
          <stop offset="1" stopColor="#a97c45" />
        </linearGradient>
      </defs>
      {/* teeth + shaft */}
      <path d="M22.5 8 H29.5 V84 H22.5 Z" fill="url(#keyG)" />
      <path d="M29.5 10 H40 V17 H34 V22 H40 V29 H29.5Z" fill="url(#keyG)" />
      <path d="M29.5 36 H37 V42 H29.5Z" fill="url(#keyG)" />
      <path d="M22.5 8 Q26 2 29.5 8Z" fill="url(#keyG)" />
      {/* head */}
      <circle cx="26" cy="104" r="22" fill="url(#keyG)" />
      <circle cx="26" cy="104" r="15.5" fill="#fff9f4" fillOpacity=".92" />
      <path
        d="M26 113 C16 105 16 96 21.5 96 C24 96 25.4 97.6 26 99 C26.6 97.6 28 96 30.5 96 C36 96 36 105 26 113Z"
        fill="#e5798c"
      />
      <circle cx="26" cy="104" r="22" fill="none" stroke="#fff" strokeOpacity=".6" />
      <path d="M24.5 12 V80" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" />
    </svg>
  );
}

function PadlockDeco({ open }: { open: boolean }) {
  return (
    <svg width="56" height="70" viewBox="0 0 56 70" style={{ overflow: "visible", filter: "drop-shadow(0 4px 5px rgba(120,80,40,.3))" }}>
      <defs>
        <linearGradient id="lockG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbeec8" />
          <stop offset=".5" stopColor="#d8b37a" />
          <stop offset="1" stopColor="#a97c45" />
        </linearGradient>
      </defs>
      <g
        style={{
          transformOrigin: "40px 30px",
          transform: open ? "translate(0px,-10px) rotate(-34deg)" : "none",
          transition: "transform .5s cubic-bezier(.3,1.4,.5,1)",
        }}
      >
        <path d="M14 32 V22 a14 14 0 0 1 28 0 V32" fill="none" stroke="url(#lockG)" strokeWidth="6.5" strokeLinecap="round" />
      </g>
      <rect x="4" y="30" width="48" height="36" rx="8" fill="url(#lockG)" />
      <rect x="4" y="30" width="48" height="36" rx="8" fill="none" stroke="#fff" strokeOpacity=".55" />
      <circle cx="28" cy="46" r="5.2" fill="#6b4635" />
      <path d="M26 48 h4 l1.4 9 h-6.8z" fill="#6b4635" />
    </svg>
  );
}

/* ---------------------------------- the letter ---------------------------------- */
function LetterPaper() {
  const L = CONFIG.letter;
  return (
    <div
      className="relative rounded-[6px] px-7 pb-9 pt-9 text-left"
      style={{
        background: "linear-gradient(180deg,#fffdf8,#fff7ec)",
        boxShadow: "0 24px 50px -20px rgba(74,34,48,.4), 0 0 0 1px rgba(201,163,106,.28)",
        backgroundImage:
          "repeating-linear-gradient(to bottom, transparent 0, transparent 33px, rgba(201,163,106,.2) 33px, rgba(201,163,106,.2) 34px), linear-gradient(180deg,#fffdf8,#fff7ec)",
        backgroundPosition: "0 52px, 0 0",
      }}
    >
      <div className="mb-1 flex items-center gap-3">
        <span className="h-px flex-1 bg-gold/40" />
        <svg width="16" height="15" viewBox="-90 -66 180 160" fill="#e5798c">
          <path d="M0,-20 C0,-70 -80,-70 -80,-20 C-80,25 -30,55 0,85 C30,55 80,25 80,-20 C80,-70 0,-70 0,-20 Z" />
        </svg>
        <span className="h-px flex-1 bg-gold/40" />
      </div>
      <p className="font-hand text-[30px] leading-[34px] text-rosedeep" style={{ marginBottom: 34 }}>
        {L.greeting}
      </p>
      {L.paragraphs.map((p, i) => (
        <p key={i} className="font-hand text-[21px] leading-[34px] text-[#4a2a3a]" style={{ marginBottom: 34 }}>
          {p}
        </p>
      ))}
      <p className="font-hand text-[22px] leading-[34px] text-[#4a2a3a]">{L.signoff}</p>
      <p className="font-script text-rose-grad inline-block pr-3 text-[34px] leading-[44px]">{L.signature}</p>
      <p className="mt-3 font-hand text-[19px] leading-[28px] text-wine/60">{L.ps}</p>

      {/* Voice Note Button */}
      <div className="mt-8 border-t border-gold/20 pt-6 flex flex-col items-center">
         <button className="flex items-center gap-3 bg-white/50 border border-gold/30 rounded-full px-5 py-2.5 hover:bg-white transition-colors group">
            <div className="w-8 h-8 rounded-full bg-rosedeep flex items-center justify-center text-white">
               <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            </div>
            <div className="text-left">
               <div className="text-[10px] uppercase tracking-widest text-gold leading-none mb-1">Play voice note</div>
               <div className="text-xs font-medium text-wine italic">from your favourite human</div>
            </div>
         </button>
         <p className="mt-3 text-[9px] text-wine/30 uppercase tracking-[0.2em] font-light">3:42 • click to listen</p>
      </div>
    </div>
  );
}

/* ---------------------------------- the section ---------------------------------- */
export function GiftSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef<HTMLDivElement>(null);
  const lockRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const { px } = useSectionScroll(sectionRef);

  const [size, setSize] = useState({ w: typeof window !== "undefined" ? window.innerWidth : 390, h: typeof window !== "undefined" ? window.innerHeight : 800 });
  const [paperH, setPaperH] = useState(900);
  const [phase, setPhase] = useState<Phase>("locked");
  const [near, setNear] = useState(false);
  const [opened, setOpened] = useState(false);
  const [base, setBase] = useState(0);
  const [raised, setRaised] = useState(false);
  const [flapOpen, setFlapOpen] = useState(false);
  const reached = (p: Phase) => ORDER.indexOf(phase) >= ORDER.indexOf(p);

  const kx = useMotionValue(0);
  const ky = useMotionValue(0);
  const kr = useMotionValue(0);
  const fy = useMotionValue(1); // flap scaleY: 1 closed → -1 open
  const envBaseY = useMotionValue(0);
  const envScale = useMotionValue(1);
  const envBaseOp = useMotionValue(0);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const upd = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = paperRef.current;
    if (!el) return;
    const upd = () => setPaperH(el.offsetHeight);
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((x) => window.clearTimeout(x));
  }, []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  /* ---- geometry ---- */
  const { w, h } = size;
  const k = Math.min(1.3, (w * 0.78) / BOX_W, h / 640);
  const boxCY = h * 0.6;
  const ENV_W = Math.min(w * 0.84, 340);
  const ENV_H = ENV_W * 0.66;
  const kk = (BOX_W * 0.6 * k) / ENV_W;
  const bodyTop = boxCY - 75 * k;
  const peekCY = bodyTop - 0.12 * ENV_H * kk;
  const hiddenCY = bodyTop + 0.5 * ENV_H * kk;
  const openCY = h * 0.5;
  const keyCY = h * 0.86;
  const LW = Math.min(w * 0.92, 480);
  const T0 = openCY - ENV_H / 2 + 0.07 * ENV_H;
  const T1 = Math.max(12, h * 0.04);
  const s0 = (ENV_W * 0.86) / LW;
  const V0 = (0.55 * ENV_H) / s0;
  const extra = Math.max(1, T1 + paperH + 28 - h);
  const P0 = 0.8 * h; // pinned "arrival" scroll before anything is opened
  const A = 1.7 * h; // letter slides out of the envelope slowly
  const Bm = A + 0.25 * h;
  const C = Bm + extra * 1.8; // reading is slow too
  const S = C + 0.9 * h;

  /* ---- envelope: where it sits while in the box / opened ---- */
  useEffect(() => {
    if (opened) return;
    if (phase === "open") {
      animate(envBaseY, peekCY, { type: "spring", stiffness: 70, damping: 15 });
      animate(envScale, kk, { type: "spring", stiffness: 70, damping: 15 });
      animate(envBaseOp, 1, { duration: 0.5 });
    } else {
      envBaseY.set(hiddenCY);
      envScale.set(kk);
      envBaseOp.set(0);
    }
  }, [phase, opened, peekCY, hiddenCY, kk, envBaseY, envScale, envBaseOp]);

  /* ---- scroll-linked motion ---- */
  // after the envelope is opened everything is measured from the scroll position at that moment
  const pxr = useTransform(px, (v) => (opened ? v - base : -1));
  const introY = useTransform(px, [-0.95 * h, 0.1 * h], [0.3 * h, 0], { clamp: true });
  const introOp = useTransform(px, [-0.85 * h, -0.1 * h], [0, 1], { clamp: true });
  const headOp = useTransform(px, [-0.75 * h, -0.2 * h], [0, 1], { clamp: true });
  const keyOp = useTransform(px, [-0.5 * h, 0], [0, 1], { clamp: true });
  const envScrollY = useTransform(pxr, [0.25 * A, 0.85 * A], [0, 0.55 * h], { clamp: true });
  const envScrollOp = useTransform(pxr, [0.4 * A, 0.8 * A], [1, 0], { clamp: true });
  const envTop = useTransform([envBaseY, envScrollY], ([a, b]: number[]) => a + b - ENV_H / 2);
  const envOp = useTransform([envBaseOp, envScrollOp], ([a, b]: number[]) => a * b);
  const boxSlideOnly = useTransform(pxr, [0, 0.55 * A], [0, 0.8 * h], { clamp: true });
  const boxOpOnly = useTransform(pxr, [0.08 * A, 0.5 * A], [1, 0], { clamp: true });
  const boxSlide = useTransform([introY, boxSlideOnly], ([a, b]: number[]) => a + b);
  const boxOp = useTransform([introOp, boxOpOnly], ([a, b]: number[]) => a * b);
  const letterY = useTransform(pxr, [0, A, Bm, C], [T0, T1, T1, T1 - extra], { clamp: true });
  const letterScale = useTransform(pxr, [0, A], [s0, 1], { clamp: true, ease: cubicBezier(0.45, 0, 0.3, 1) });
  const clipBottom = useTransform(pxr, [0, 0.3 * A, A], [Math.max(0, paperH - V0), Math.max(0, paperH - V0), 0], { clamp: true });
  const clip = useTransform(clipBottom, (v) => `inset(0px 0px ${Math.max(0, v).toFixed(1)}px 0px round 6px)`);
  const letterZ = useTransform(pxr, (v) => (v > 0.3 * A ? 150 : 135));
  const scrollHintOp = useTransform(pxr, [0, 0.1 * A], [1, 0], { clamp: true });
  const flapZ = useTransform(fy, (v) => (v > 0 ? (raised ? 145 : 45) : 132));
  const flapBg = useTransform(fy, (v) =>
    v > 0 ? "linear-gradient(170deg,#fdeae5,#f5d3cd)" : "linear-gradient(190deg,#efc4be,#e6b0aa)"
  );
  const sealOp = useTransform(fy, [1, 0.55], [1, 0], { clamp: true });

  const envZ = raised ? 130 : 30;
  const frontZ = raised ? 140 : 40;

  /* ---- key interaction ---- */
  const measure = () => {
    const kr0 = keyRef.current?.getBoundingClientRect();
    const lr = lockRef.current?.getBoundingClientRect();
    if (!kr0 || !lr) return null;
    return {
      tip: { x: kr0.left + kr0.width / 2, y: kr0.top + 12 },
      hole: { x: lr.left + lr.width / 2, y: lr.top + lr.height * 0.66 },
    };
  };

  const doUnlock = () => {
    const m = measure();
    if (!m) return;
    audio.click();
    setNear(false);
    setPhase("snap");
    animate(kx, kx.get() + (m.hole.x - m.tip.x), { duration: 0.35, ease: "easeOut" });
    animate(ky, ky.get() + (m.hole.y - m.tip.y), { duration: 0.35, ease: "easeOut" });
    later(() => {
      setPhase("turn");
      animate(kr, 80, { duration: 0.55, ease: [0.3, 1.3, 0.5, 1] });
      audio.click();
    }, 450);
    later(() => {
      setPhase("unlock");
      audio.unlock();
      const r = lockRef.current?.getBoundingClientRect();
      if (r) goldPuff(r.left + r.width / 2, r.top + r.height / 2);
    }, 1150);
    later(() => {
      setPhase("lid");
      audio.whoosh();
    }, 1900);
    later(() => setPhase("open"), 2700);
  };

  const onKeyDrag = () => {
    if (phase !== "locked") return;
    const m = measure();
    if (!m) return;
    setNear(Math.hypot(m.hole.x - m.tip.x, m.hole.y - m.tip.y) < 100);
  };
  const onKeyEnd = () => {
    if (phase !== "locked") return;
    const m = measure();
    if (m && Math.hypot(m.hole.x - m.tip.x, m.hole.y - m.tip.y) < 90) {
      doUnlock();
    } else {
      setNear(false);
      animate(kx, 0, { type: "spring", stiffness: 160, damping: 16 });
      animate(ky, 0, { type: "spring", stiffness: 160, damping: 16 });
    }
  };

  /* ---- envelope click ---- */
  const openEnvelope = () => {
    if (phase !== "open" || opened) return;
    audio.click();
    setBase(Math.min(Math.max(0, px.get()), P0));
    setOpened(true);
    const cfg = { duration: 1.1, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] };
    animate(envBaseY, openCY, cfg);
    animate(envScale, 1, cfg);
    later(() => setRaised(true), 420);
    later(() => {
      audio.whoosh();
      animate(fy, -1, { duration: 0.8, ease: "easeInOut" });
    }, 1150);
    later(() => setFlapOpen(true), 1750);
  };

  const heading =
    phase === "open" && !opened
      ? { k: "open", a: "Your gift is here", b: "tap the little letter" }
      : !reached("lid")
      ? { k: "locked", a: "Locked, just for you", b: "drag the golden key to the lock" }
      : { k: "x", a: "", b: "" };

  const showTopHeading = !opened && heading.a !== "";

  return (
    <section
      ref={sectionRef}
      className="relative"
      style={{ height: opened ? `calc(100svh + ${base + S}px)` : `calc(100svh + ${P0}px)` }}
    >
      <div ref={stageRef} className="sticky top-0 h-svh w-full overflow-hidden">
        {/* heading */}
        <motion.div style={{ opacity: headOp }} className="pointer-events-none absolute inset-x-0 top-[6vh] z-[5] px-6 text-center">
          <AnimatePresence mode="wait">
            {showTopHeading && (
              <motion.div
                key={heading.k}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.7 }}
              >
                <p className="text-[10px] font-light uppercase tracking-[0.55em] text-gold">chapter two</p>
                <h2 className="font-serif mt-2 text-[clamp(1.9rem,6vw,3rem)] font-medium italic leading-none text-wine">
                  {heading.a}
                </h2>
                <p className="mt-3 font-serif text-lg italic text-wine/60">{heading.b}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* ===== box: back wall + brownies ===== */}
        <motion.div
          className="absolute left-1/2 top-0"
          style={{ width: BOX_W, height: 0, x: "-50%", y: boxSlide, opacity: boxOp, zIndex: 10, top: boxCY, scale: k, transformOrigin: "50% 0%" }}
        >
          <div
            className="absolute"
            style={{ left: 18, width: 264, top: -100, height: 30, borderRadius: "6px 6px 0 0", background: "linear-gradient(#e08a9b,#e9a0ae)", clipPath: "polygon(2% 0,98% 0,100% 100%,0 100%)" }}
          />
          <div className="absolute" style={{ left: 26, top: -126, transform: "rotate(-7deg)" }}>
            <Brownie drizzle />
          </div>
          <div className="absolute" style={{ left: 190, top: -124, transform: "rotate(6deg)" }}>
            <Brownie />
          </div>
          <div className="absolute" style={{ left: 106, top: -124, transform: "rotate(-2deg)" }}>
            <Brownie berry />
          </div>
          <div className="absolute" style={{ left: 60, top: -122, transform: "rotate(5deg) scale(.82)" }}>
            <Brownie drizzle />
          </div>
        </motion.div>

        {/* ===== envelope: back ===== */}
        <motion.div
          className="absolute left-1/2 top-0"
          style={{ width: ENV_W, height: ENV_H, x: "-50%", y: envTop, scale: envScale, opacity: envOp, zIndex: envZ, transformOrigin: "50% 50%" }}
        >
          <div
            className="h-full w-full rounded-[8px]"
            style={{ background: "linear-gradient(#efc7c1,#e5b0aa)", boxShadow: "0 18px 40px -16px rgba(74,34,48,.45)" }}
          />
        </motion.div>

        {/* ===== the letter (slides out of the envelope while scrolling) ===== */}
        <motion.div
          className="pointer-events-none absolute left-1/2 top-0"
          style={{
            width: LW,
            x: "-50%",
            y: letterY,
            scale: letterScale,
            transformOrigin: "50% 0%",
            clipPath: clip,
            zIndex: letterZ,
            opacity: flapOpen ? 1 : 0,
            transition: "opacity .5s ease",
          }}
        >
          <div ref={paperRef}>
            <LetterPaper />
          </div>
        </motion.div>

        {/* ===== envelope: front pocket ===== */}
        <motion.div
          className="absolute left-1/2 top-0"
          style={{
            width: ENV_W,
            height: ENV_H,
            x: "-50%",
            y: envTop,
            scale: envScale,
            opacity: envOp,
            zIndex: frontZ,
            transformOrigin: "50% 50%",
            cursor: phase === "open" && !opened ? "pointer" : "default",
          }}
          onClick={openEnvelope}
        >
          <div className="h-full w-full overflow-hidden rounded-[8px]">
            <svg width="100%" height="100%" viewBox="0 0 300 198" preserveAspectRatio="none">
              <path d="M0 0 L150 100 L0 198Z" fill="#f7d9d3" />
              <path d="M300 0 L150 100 L300 198Z" fill="#f6d6d0" />
              <path d="M0 198 L150 100 L300 198Z" fill="#fbe7e2" />
              <path d="M0 0 L150 100 L300 0 M0 198 L150 100 L300 198" fill="none" stroke="#e8bab3" strokeWidth="1" />
              <path d="M0 0 L0 198 M300 0 L300 198" stroke="#fff" strokeOpacity=".4" />
            </svg>
          </div>
        </motion.div>

        {/* ===== envelope: flap ===== */}
        <motion.div
          className="pointer-events-none absolute left-1/2 top-0"
          style={{ width: ENV_W, height: ENV_H, x: "-50%", y: envTop, scale: envScale, opacity: envOp, zIndex: flapZ, transformOrigin: "50% 50%" }}
        >
          <motion.div
            className="absolute left-0 top-0 w-full"
            style={{
              height: "53.5%",
              clipPath: "polygon(0 0, 100% 0, 50% 100%)",
              background: flapBg,
              scaleY: fy,
              transformOrigin: "50% 0%",
            }}
          >
            <motion.div
              className="absolute left-1/2 grid place-items-center rounded-full"
              style={{
                top: "50%",
                width: ENV_W * 0.11,
                height: ENV_W * 0.11,
                x: "-50%",
                opacity: sealOp,
                background: "radial-gradient(circle at 35% 30%, #e0607f, #a83454)",
                boxShadow: "0 3px 8px rgba(120,30,60,.45), inset 0 1px 2px rgba(255,255,255,.5)",
              }}
            >
              <svg width="42%" height="42%" viewBox="-90 -66 180 160" fill="#ffd9e0">
                <path d="M0,-20 C0,-70 -80,-70 -80,-20 C-80,25 -30,55 0,85 C30,55 80,25 80,-20 C80,-70 0,-70 0,-20 Z" />
              </svg>
            </motion.div>
          </motion.div>
        </motion.div>

        {/* ===== box: front, lock ===== */}
        <motion.div
          className="absolute left-1/2 top-0"
          style={{ width: BOX_W, height: 0, x: "-50%", y: boxSlide, opacity: boxOp, zIndex: 60, top: boxCY, scale: k, transformOrigin: "50% 0%" }}
        >
          <div
            className="absolute"
            style={{
              left: 15,
              width: 270,
              top: -75,
              height: 150,
              borderRadius: "5px 5px 14px 14px",
              background: "linear-gradient(160deg,#f7b9c4 0%,#ee93a6 55%,#e07e93 100%)",
              boxShadow: "0 30px 50px -22px rgba(194,74,104,.55), inset 0 1px 0 rgba(255,255,255,.5)",
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[7px]" style={{ borderRadius: "5px 5px 0 0", background: "linear-gradient(#fcd3da,#f7b9c4)" }} />
            <div className="absolute inset-y-0 left-1/2 w-[40px] -translate-x-1/2" style={{ background: "linear-gradient(90deg,#c89a62,#f3dfae 45%,#c89a62)" }} />
            <div className="absolute inset-0 rounded-[inherit]" style={{ background: "linear-gradient(115deg, rgba(255,255,255,.28), transparent 38%)" }} />
            {/* little tag */}
            <div
              className="absolute grid place-items-center"
              style={{ left: 168, top: 74, width: 70, height: 34, background: "#fffaf3", borderRadius: 4, transform: "rotate(7deg)", boxShadow: "0 4px 10px rgba(74,34,48,.2)" }}
            >
              <span className="absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-gold/70" />
              <span className="font-display ml-2 text-[15px] font-semibold italic leading-none text-rosedeep">{CONFIG.name}</span>
            </div>
          </div>

          {/* padlock */}
          <AnimatePresence>
            {!reached("lid") && (
              <motion.div
                key="lock"
                className="absolute"
                style={{ left: 122, top: -62, width: 56, height: 70 }}
                animate={reached("unlock") ? { y: 170, rotate: 24, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
                transition={reached("unlock") ? { delay: 0.45, duration: 0.7, ease: "easeIn" } : { duration: 0.2 }}
                exit={{ opacity: 0 }}
              >
                <div ref={lockRef} className="relative h-full w-full">
                  {near && (
                    <span className="absolute left-1/2 top-[62%] h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold" style={{ animation: "ringpulse 1s ease-out infinite" }} />
                  )}
                  <PadlockDeco open={reached("unlock")} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* ===== lid ===== */}
        <motion.div
          className="absolute left-1/2 top-0"
          style={{ width: BOX_W, height: 0, x: "-50%", y: boxSlide, opacity: boxOp, zIndex: 80, top: boxCY, scale: k, transformOrigin: "50% 0%" }}
        >
          <motion.div
            className="absolute"
            style={{ left: 0, width: BOX_W, top: -122, height: 54, transformOrigin: "20% 100%" }}
            animate={reached("lid") ? { y: -190, x: 70, rotate: -18, opacity: 0 } : { y: 0, x: 0, rotate: 0, opacity: 1 }}
            transition={{ duration: reached("lid") ? 1.1 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <div
              className="absolute inset-0"
              style={{
                borderRadius: 10,
                background: "linear-gradient(165deg,#fac6cf,#f19fb0 70%,#e68aa0)",
                boxShadow: "0 14px 24px -12px rgba(194,74,104,.55), inset 0 1px 0 rgba(255,255,255,.6)",
              }}
            />
            <div className="absolute inset-y-0 left-1/2 w-[40px] -translate-x-1/2" style={{ background: "linear-gradient(90deg,#c89a62,#f3dfae 45%,#c89a62)" }} />
            <div className="absolute inset-0" style={{ borderRadius: 10, background: "linear-gradient(115deg, rgba(255,255,255,.3), transparent 40%)" }} />
            <div className="absolute left-1/2 -translate-x-1/2" style={{ top: -54 }}>
              <BowDeco />
            </div>
          </motion.div>
        </motion.div>

        {/* shadow under the box */}
        <motion.div
          className="pointer-events-none absolute left-1/2 rounded-[50%]"
          style={{ width: BOX_W * k * 1.05, height: 26, x: "-50%", top: boxCY + 66 * k, background: "radial-gradient(closest-side, rgba(120,60,80,.28), transparent)", opacity: boxOp, y: boxSlide, zIndex: 5 }}
        />

        {/* ===== key ===== */}
        <AnimatePresence>
          {phase !== "open" && !reached("lid") && (
            <motion.div
              key="key"
              ref={keyRef}
              drag={phase === "locked"}
              dragMomentum={false}
              dragElastic={0}
              onDrag={onKeyDrag}
              onDragEnd={onKeyEnd}
              onTap={() => {
                if (phase === "locked" && Math.abs(kx.get()) < 6 && Math.abs(ky.get()) < 6) doUnlock();
              }}
              whileDrag={{ scale: 1.1 }}
              initial={false}
              exit={{ opacity: 0, transition: { duration: 0.5 } }}
              className="no-select absolute left-1/2 z-[90] cursor-grab touch-none active:cursor-grabbing"
              style={{ x: kx, y: ky, rotate: kr, marginLeft: -26, top: keyCY - 66, originY: 0.1, opacity: keyOp }}
            >
              <div className={phase === "locked" && !near ? "anim-bob" : ""}>
                <KeyDeco />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {phase === "locked" && (
            <motion.p
              key="keyhint"
              className="pointer-events-none absolute inset-x-0 z-[5] text-center font-serif text-base italic text-wine/45"
              style={{ top: keyCY + 72, opacity: keyOp }}
              initial={false}
              exit={{ opacity: 0 }}
            >
              ↑ drag me up
            </motion.p>
          )}
        </AnimatePresence>

        {/* tap hint above the envelope */}
        <AnimatePresence>
          {phase === "open" && !opened && (
            <motion.div
              key="taphint"
              className="absolute left-1/2 z-[160] -translate-x-1/2 cursor-pointer"
              onClick={openEnvelope}
              style={{ top: Math.max(h * 0.22, peekCY - ENV_H * kk * 0.5 - 52) }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.9 }}
            >
              <span className="glass anim-bob inline-block rounded-full px-4 py-1.5 font-serif text-base italic text-wine/80">
                tap the letter ✉
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* scroll hint after the envelope opened */}
        <AnimatePresence>
          {flapOpen && (
            <motion.div
              key="scrollhint"
              className="pointer-events-none absolute inset-x-0 bottom-[5vh] z-[170] flex flex-col items-center gap-2 text-[10px] font-light uppercase tracking-[0.5em] text-wine/55"
              style={{ opacity: scrollHintOp }}
              initial={{ y: 10 }}
              animate={{ y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
                scroll to read
              </motion.span>
              <span className="relative block h-9 w-px overflow-hidden bg-wine/15">
                <span className="absolute inset-x-0 top-0 h-4 animate-[bob_1.8s_ease-in-out_infinite] bg-gold" />
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

