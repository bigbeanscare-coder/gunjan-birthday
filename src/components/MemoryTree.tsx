import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useTransform, type MotionValue } from "framer-motion";
import { CONFIG } from "../config";
import { useSectionScroll } from "../hooks/useScrollProgress";
import {
  generateTree,
  type Branch,
  type LayoutName,
  type Leaf,
  type Seg,
  type ShapeName,
  type Site,
} from "../lib/tree";
import { Backdrop, Birds, Bulbs, Butterflies, Fireflies, Hills, Sign } from "./TreeDecor";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOutBack = (x: number) => {
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/* ---------------------------------- shapes ---------------------------------- */
const HEART100 =
  "M0,-12.5 C0,-43.75 -50,-43.75 -50,-12.5 C-50,15.6 -18.75,34.4 0,53 C18.75,34.4 50,15.6 50,-12.5 C50,-43.75 0,-43.75 0,-12.5 Z";
const LEAF100 = "M0,-50 C40,-28 46,20 0,50 C-46,20 -40,-28 0,-50 Z";
const HEX100 = "0,-50 43.3,-25 43.3,25 0,50 -43.3,25 -43.3,-25";

function ShapePath({ shape, w, h, ...rest }: { shape: ShapeName; w: number; h: number } & React.SVGProps<SVGElement>) {
  const p = rest as Record<string, unknown>;
  switch (shape) {
    case "circle":
    case "oval":
      return <ellipse rx={w / 2} ry={h / 2} {...p} />;
    case "squircle":
    case "polaroid":
      return <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={shape === "polaroid" ? 3 : w * 0.3} {...p} />;
    case "arch":
      return (
        <path
          d={`M${-w / 2} ${h / 2} V${-h / 2 + w / 2} A${w / 2} ${w / 2} 0 0 1 ${w / 2} ${-h / 2 + w / 2} V${h / 2} Z`}
          {...p}
        />
      );
    case "heart":
      return <path d={HEART100} transform={`scale(${w / 100} ${h / 89}) translate(0 -8.6)`} {...p} />;
    case "leaf":
      return <path d={LEAF100} transform={`scale(${w / 63} ${h / 100})`} {...p} />;
    case "hexagon":
      return <polygon points={HEX100} transform={`scale(${w / 86.6} ${h / 100})`} {...p} />;
  }
}

function PhotoFrame({ site, src, id }: { site: Site; src: string; id: string }) {
  const { shape, w, h } = site;
  if (shape === "polaroid") {
    const pad = w * 0.075;
    const foot = h * 0.2;
    return (
      <g>
        <rect x={-w / 2} y={-h / 2 + 8} width={w} height={h} rx="3" fill="#4a2230" opacity=".25" filter="url(#blur6)" />
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="3" fill="#fffdf9" stroke="#efe0d0" strokeWidth=".8" />
        <rect x={-w / 2 + pad} y={-h / 2 + pad} width={w - pad * 2} height={h - pad - foot} fill="url(#phBase)" />
        <image
          href={src}
          x={-w / 2 + pad}
          y={-h / 2 + pad}
          width={w - pad * 2}
          height={h - pad - foot}
          preserveAspectRatio="xMidYMid slice"
        />
        <text x="0" y={h / 2 - foot * 0.28} textAnchor="middle" fontSize={h * 0.11} fill="#c2476a" className="font-script">
          us ♥
        </text>
        <rect x="-18" y={-h / 2 - 6} width="36" height="13" fill="#e9c98f" opacity=".65" transform={`rotate(-4 0 ${-h / 2})`} />
      </g>
    );
  }
  const clipId = `clip-${id}`;
  return (
    <g>
      <clipPath id={clipId}>
        <ShapePath shape={shape} w={w} h={h} />
      </clipPath>
      <g transform="translate(0 8)" opacity=".27" filter="url(#blur6)">
        <ShapePath shape={shape} w={w} h={h} fill="#4a2230" />
      </g>
      <ShapePath shape={shape} w={w} h={h} fill="url(#phBase)" />
      <image
        href={src}
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        preserveAspectRatio="xMidYMid slice"
        clipPath={`url(#${clipId})`}
      />
      <ShapePath shape={shape} w={w} h={h} fill="none" stroke="#fff" strokeWidth="5.5" strokeLinejoin="round" />
      <ShapePath shape={shape} w={w} h={h} fill="none" stroke="#e9c98f" strokeWidth=".9" strokeOpacity=".95" strokeLinejoin="round" />
    </g>
  );
}

/* --------------------------------- tree parts --------------------------------- */
function SegPath({
  seg,
  t0,
  t1,
  progress,
  shine,
}: {
  seg: Seg;
  t0: number;
  t1: number;
  progress: MotionValue<number>;
  shine: boolean;
}) {
  const pl = useTransform(progress, [t0, t1], [0, 1], { clamp: true });
  const op = useTransform(pl, (v) => (v > 0.002 ? 1 : 0));
  return (
    <>
      <motion.path
        d={seg.d}
        fill="none"
        stroke="url(#bark)"
        strokeWidth={seg.w}
        strokeLinecap="round"
        style={{ pathLength: pl, opacity: op }}
      />
      {shine && (
        <motion.path
          d={seg.d}
          fill="none"
          stroke="#fff3e8"
          strokeOpacity=".17"
          strokeWidth={seg.w * 0.3}
          strokeLinecap="round"
          style={{ pathLength: pl, opacity: op }}
        />
      )}
    </>
  );
}

function BranchEl({ b, progress }: { b: Branch; progress: MotionValue<number> }) {
  const span = b.t1 - b.t0;
  return (
    <>
      {b.segs.map((s, i) => (
        <SegPath key={i} seg={s} t0={b.t0 + span * s.a} t1={b.t0 + span * s.b} progress={progress} shine={b.depth <= 1} />
      ))}
    </>
  );
}

function LeafEl({ leaf, progress }: { leaf: Leaf; progress: MotionValue<number> }) {
  const sc = useTransform(progress, (p) => easeOutBack(clamp01((p - leaf.t) / 0.03)));
  const op = useTransform(progress, (p) => (p >= leaf.t ? 1 : 0));
  return (
    <g transform={`translate(${leaf.x.toFixed(1)} ${leaf.y.toFixed(1)}) rotate(${leaf.rot.toFixed(1)})`}>
      <motion.g style={{ scale: sc, opacity: op }}>
        <g className="sway" style={{ transformOrigin: "0px 0px" }}>
          {leaf.heart ? (
            <g transform={`rotate(-90) scale(${0.17 * leaf.s})`}>
              <path d={HEART100} fill="#f2a6b4" />
            </g>
          ) : (
            <g transform={`scale(${leaf.s})`}>
              <path d="M0 0 C5 -9 18 -9 27 0 C18 9 5 9 0 0Z" fill={leaf.color} />
              <path d="M2 0 L22 0" stroke="#fff" strokeOpacity=".55" strokeWidth=".9" />
            </g>
          )}
        </g>
      </motion.g>
    </g>
  );
}

function Hanging({
  site,
  index,
  src,
  progress,
  onOpen,
}: {
  site: Site;
  index: number;
  src: string;
  progress: MotionValue<number>;
  onOpen: () => void;
}) {
  const sc = useTransform(progress, (p) => easeOutBack(clamp01((p - site.t) / 0.05)));
  const op = useTransform(progress, (p) => clamp01((p - site.t) / 0.02));
  const off = site.cy - site.y;
  const stringEnd = site.shape === "heart" ? off - site.h * 0.237 : off - site.h / 2;
  return (
    <g transform={`translate(${site.x.toFixed(1)} ${site.y.toFixed(1)})`}>
      <g
        className="swing"
        style={{ transformOrigin: "0px 0px", animationDelay: `${-(index * 1.3)}s`, animationDuration: `${4.8 + (index % 3) * 0.7}s` }}
      >
        <motion.g style={{ scale: sc, opacity: op, cursor: "pointer" }} onClick={onOpen}>
          <line x1="0" y1="0" x2="0" y2={stringEnd} stroke="#a9805f" strokeWidth="1.3" />
          <circle cx="0" cy="0" r="3.2" fill="url(#goldDot)" />
          <g transform={`translate(0 ${off})`}>
            <PhotoFrame site={site} src={src} id={String(index)} />
          </g>
        </motion.g>
      </g>
    </g>
  );
}

function FallingPetals() {
  const items = useMemo(
    () =>
      [
        { l: 8, d: 0, t: 19, c: "#e8b3bb", s: 18, heart: false },
        { l: 24, d: 6, t: 23, c: "#f2a6b4", s: 15, heart: true },
        { l: 41, d: 11, t: 21, c: "#f1d7ad", s: 16, heart: false },
        { l: 63, d: 3, t: 25, c: "#f2a6b4", s: 13, heart: true },
        { l: 78, d: 9, t: 20, c: "#c3d3b2", s: 17, heart: false },
        { l: 92, d: 14, t: 24, c: "#f2c6cc", s: 15, heart: false },
        { l: 52, d: 16, t: 27, c: "#e8b3bb", s: 14, heart: true },
      ] as const,
    []
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {items.map((i, k) => (
        <svg
          key={k}
          className="absolute top-0"
          width={i.s * 1.8}
          height={i.s * 1.2}
          viewBox="-2 -12 30 24"
          style={{ left: `${i.l}%`, animation: `fall ${i.t}s linear ${i.d}s infinite`, opacity: 0 }}
        >
          {i.heart ? (
            <path transform="translate(13 0) scale(.2)" d="M0,-20 C0,-70 -80,-70 -80,-20 C-80,25 -30,55 0,85 C30,55 80,25 80,-20 C80,-70 0,-70 0,-20 Z" fill={i.c} />
          ) : (
            <>
              <path d="M0 0 C5 -9 18 -9 27 0 C18 9 5 9 0 0Z" fill={i.c} />
              <path d="M2 0 L22 0" stroke="#fff" strokeOpacity=".5" strokeWidth=".9" />
            </>
          )}
        </svg>
      ))}
    </div>
  );
}

/* ----------------------------------- section ----------------------------------- */
export function MemoryTree() {
  const ref = useRef<HTMLElement>(null);
  const { progress } = useSectionScroll(ref);
  const [open, setOpen] = useState<number | null>(null);

  const photos = CONFIG.photos;
  const count = Math.min(10, Math.max(6, photos.length));
  const [layout, setLayout] = useState<LayoutName>(() =>
    typeof window !== "undefined" && window.innerWidth / window.innerHeight >= 0.8 ? "wide" : "portrait"
  );
  useEffect(() => {
    const upd = () => setLayout(window.innerWidth / window.innerHeight >= 0.8 ? "wide" : "portrait");
    window.addEventListener("resize", upd);
    return () => window.removeEventListener("resize", upd);
  }, []);
  const tree = useMemo(() => generateTree(count, layout), [count, layout]);
  const { vb } = tree;

  const introOp = useTransform(progress, [0.02, 0.1], [1, 0]);
  const introY = useTransform(progress, [0.02, 0.1], [0, -16]);
  const outroOp = useTransform(progress, [0.9, 0.97], [0, 1]);
  const outroY = useTransform(progress, [0.9, 0.97], [14, 0]);
  const trunkP = useTransform(progress, [tree.branches[0].t0, tree.branches[0].t1], [0, 1], { clamp: true });
  const barW = useTransform(progress, [0, 1], ["0%", "100%"]);

  const srcFor = (i: number) => photos[i % Math.max(1, photos.length)];

  return (
    <section ref={ref} className="relative" style={{ height: "900vh" }}>
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        <FallingPetals />
        <Fireflies progress={progress} />
        <Butterflies progress={progress} />

        {/* headings */}
        <div className="pointer-events-none absolute inset-x-0 top-[4.5vh] z-10 px-6 text-center">
          <motion.div style={{ opacity: introOp, y: introY }} className="absolute inset-x-0">
            <p className="text-[10px] font-light uppercase tracking-[0.55em] text-gold">chapter one</p>
            <h2 className="font-serif mt-2 text-[clamp(1.9rem,6vw,3rem)] font-medium italic leading-none text-wine">
              The tree of us
            </h2>
            <p className="mt-3 font-serif text-lg italic text-wine/60">scroll slowly — it grows one branch at a time</p>
          </motion.div>
          <motion.div style={{ opacity: outroOp, y: outroY }} className="absolute inset-x-0">
            <p className="text-[10px] font-light uppercase tracking-[0.55em] text-gold">every branch, a memory</p>
            <h2 className="font-serif mt-2 text-[clamp(1.7rem,5.4vw,2.7rem)] font-medium italic leading-tight text-wine">
              Every memory, <span className="text-rose-grad">you</span>.
            </h2>
            <p className="mt-2 font-serif text-base italic text-wine/55">tap any photo ✦</p>
          </motion.div>
        </div>

        {/* slim growth meter */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
          <div className="h-[2px] w-28 overflow-hidden rounded-full bg-wine/10">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-gold to-rose" style={{ width: barW }} />
          </div>
        </div>

        <svg
          className="absolute inset-0 h-full w-full"
          viewBox={`0 0 ${vb.w} ${vb.h}`}
          preserveAspectRatio="xMidYMax meet"
        >
          <defs>
            <linearGradient id="bark" gradientUnits="userSpaceOnUse" x1="0" y1={vb.baseY + 5} x2="0" y2={vb.baseY - vb.maxH}>
              <stop offset="0" stopColor="#5a3a36" />
              <stop offset=".5" stopColor="#7d5850" />
              <stop offset="1" stopColor="#a47f72" />
            </linearGradient>
            <linearGradient id="phBase" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f9d9de" />
              <stop offset="1" stopColor="#f3e3c7" />
            </linearGradient>
            <radialGradient id="goldDot">
              <stop offset="0" stopColor="#f7e3b5" />
              <stop offset="1" stopColor="#b98a55" />
            </radialGradient>
            <filter id="blur6" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
          </defs>

          <Backdrop vb={vb} progress={progress} />
          <Hills vb={vb} progress={progress} />
          <Sign vb={vb} progress={progress} />

          {/* roots */}
          <g transform={`translate(${vb.cx} ${vb.baseY}) translate(-320 -905)`}>
            {[
              "M317 902 C306 904 294 906 280 912",
              "M323 902 C334 904 346 906 360 912",
              "M320 903 C318 908 316 913 312 918",
            ].map((d, i) => (
              <motion.path
                key={i}
                d={d}
                stroke="url(#bark)"
                strokeWidth={9 - i * 2.5}
                strokeLinecap="round"
                fill="none"
                style={{ pathLength: trunkP }}
              />
            ))}
          </g>

          {tree.branches.map((b) => (
            <BranchEl key={b.id} b={b} progress={progress} />
          ))}
          {tree.leaves.map((l, i) => (
            <LeafEl key={i} leaf={l} progress={progress} />
          ))}
          <Bulbs bulbs={tree.bulbs} progress={progress} />
          {tree.bird && <Birds bird={tree.bird} progress={progress} />}
          {tree.sites.map((s, i) => (
            <Hanging key={i} site={s} index={i} src={srcFor(i)} progress={progress} onOpen={() => setOpen(i)} />
          ))}
        </svg>
      </div>

      <AnimatePresence>
        {open !== null && (
          <motion.div
            key="lightbox"
            className="fixed inset-0 z-[90] grid place-items-center bg-wine/45 p-6 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
          >
            <motion.figure
              initial={{ scale: 0.85, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", stiffness: 220, damping: 22 }}
              className="max-w-[90vw] text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={srcFor(open)}
                alt={CONFIG.captions[open % CONFIG.captions.length]}
                className="max-h-[72vh] max-w-[88vw] rounded-[22px] border-[10px] border-white object-cover shadow-2xl"
              />
              <figcaption className="mt-5 font-serif text-2xl italic text-white">
                {CONFIG.captions[open % CONFIG.captions.length]}
              </figcaption>
              <button
                onClick={() => setOpen(null)}
                className="mt-3 text-[11px] font-light uppercase tracking-[0.4em] text-white/70"
              >
                close
              </button>
            </motion.figure>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
