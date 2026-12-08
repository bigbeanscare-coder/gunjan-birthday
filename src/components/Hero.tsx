import { useEffect, useState } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { CONFIG } from "../config";
import { audio } from "../lib/audio";
import { ArcheryScene, HEART_PATH } from "./ArcheryScene";
import { Countdown } from "./Countdown";

export type Stage = "splash" | "play" | "revealed";

const rise: Variants = {
  hidden: { opacity: 0, y: 26, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 1.1, ease: [0.22, 1, 0.36, 1] } },
};
const pop: Variants = {
  hidden: { opacity: 0, scale: 0.2, rotate: -12 },
  show: { opacity: 1, scale: 1, rotate: 0, transition: { type: "spring", stiffness: 140, damping: 11, mass: 0.9 } },
};

function Sparkle({ className = "", size = 14 }: { className?: string; size?: number }) {
  return (
    <svg className={`anim-twinkle absolute ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="#c9a36a">
      <path d="M12 0 L14 10 L24 12 L14 14 L12 24 L10 14 L0 12 L10 10 Z" />
    </svg>
  );
}

function Reveal() {
  const [wish, setWish] = useState(0);

  useEffect(() => {
    audio.glow();
    const id = window.setInterval(() => setWish((w) => (w + 1) % CONFIG.wishes.length), 4800);
    return () => window.clearInterval(id);
  }, []);

  return (
    <motion.div
      className="relative flex min-h-svh flex-col items-center justify-center px-5 pb-28 pt-16 text-center"
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.28, delayChildren: 0.1 } } }}
    >
      <motion.div variants={pop} className="relative">
        <div
          className="anim-glow absolute -inset-14 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(255,150,175,.75), rgba(255,190,205,.3) 45%, transparent 70%)" }}
        />
        <div
          className="absolute -inset-24 rounded-full opacity-70 blur-2xl"
          style={{ background: "radial-gradient(circle, rgba(255,214,150,.55), transparent 65%)" }}
        />
        <svg
          className="relative"
          width="110"
          height="104"
          viewBox="-90 -66 180 160"
          style={{ animation: "heartbeat 1.7s ease-in-out infinite", filter: "drop-shadow(0 8px 22px rgba(229,121,140,.65))" }}
        >
          <defs>
            <linearGradient id="rvHeart" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffb4c3" />
              <stop offset=".5" stopColor="#ec6a85" />
              <stop offset="1" stopColor="#c2395c" />
            </linearGradient>
          </defs>
          <path d={HEART_PATH} fill="url(#rvHeart)" stroke="#fff" strokeOpacity=".8" strokeWidth="3" strokeLinejoin="round" />
          <path d="M-58 -34 C-62 -50 -42 -56 -30 -46" stroke="#fff" strokeOpacity=".7" strokeWidth="7" strokeLinecap="round" fill="none" />
        </svg>
        <Sparkle className="-left-10 top-0" size={16} />
        <Sparkle className="-right-9 top-6" size={11} />
        <Sparkle className="-right-4 -top-5" size={18} />
      </motion.div>

      <motion.p variants={rise} className="mt-9 text-[11px] font-light uppercase tracking-[0.55em] text-gold">
        today is all about you
      </motion.p>

      <motion.h2 variants={rise} className="mt-3 font-serif text-[clamp(2rem,7vw,3.4rem)] font-medium italic leading-none text-wine">
        Happy Birthday
      </motion.h2>

      <motion.div variants={rise} className="-mt-1">
        <h1
          className="name-display text-gold-grad text-[clamp(4.2rem,19vw,9.5rem)]"
          style={{ filter: "drop-shadow(0 8px 24px rgba(229,121,140,.3))" }}
        >
          {CONFIG.name}
        </h1>
      </motion.div>

      <motion.div variants={rise} className="mt-1 flex min-h-[4.4rem] max-w-md items-start justify-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={wish}
            initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
            transition={{ duration: 0.8 }}
            className="font-serif text-[1.35rem] italic leading-snug text-wine/80 sm:text-2xl"
          >
            “{CONFIG.wishes[wish]}”
          </motion.p>
        </AnimatePresence>
      </motion.div>

      <motion.div variants={rise} className="mt-7">
        <Countdown />
      </motion.div>

      <motion.div
        variants={rise}
        className="absolute bottom-7 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[10px] font-light uppercase tracking-[0.5em] text-wine/50"
      >
        scroll
        <span className="relative block h-9 w-px overflow-hidden bg-wine/15">
          <span className="absolute inset-x-0 top-0 h-4 animate-[bob_1.8s_ease-in-out_infinite] bg-gold" />
        </span>
      </motion.div>
    </motion.div>
  );
}

export function Hero({ stage, onArrowsDone }: { stage: Stage; onArrowsDone: () => void }) {
  return (
    <section className="relative min-h-svh w-full">
      <AnimatePresence mode="wait">
        {stage === "play" && (
          <motion.div
            key="play"
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 1.2, delay: 0.2 } }}
            exit={{ opacity: 0, transition: { duration: 0.8 } }}
          >
            <ArcheryScene onDone={onArrowsDone} />
          </motion.div>
        )}
        {stage === "revealed" && <Reveal key="reveal" />}
      </AnimatePresence>
    </section>
  );
}
