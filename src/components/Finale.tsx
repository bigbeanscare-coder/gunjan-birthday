import { useState } from "react";
import { motion } from "framer-motion";
import { CONFIG } from "../config";
import { audio } from "../lib/audio";
import { richConfetti } from "../lib/confetti";

export function Finale() {
  const [rounds, setRounds] = useState(0);

  const celebrate = () => {
    audio.birthday();
    richConfetti();
    setRounds((n) => n + 1);
  };

  return (
    <footer className="relative flex min-h-[90svh] flex-col items-center justify-center px-6 pb-20 pt-10 text-center">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center"
      >
        <motion.svg
          key={rounds}
          width="52"
          height="48"
          viewBox="-90 -66 180 160"
          className="anim-glow"
          initial={{ scale: rounds ? 0.6 : 1 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 10 }}
          style={{ filter: "drop-shadow(0 6px 14px rgba(229,121,140,.5))" }}
        >
          <defs>
            <linearGradient id="fnHeart" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffb4c3" />
              <stop offset="1" stopColor="#c2395c" />
            </linearGradient>
          </defs>
          <path d="M0,-20 C0,-70 -80,-70 -80,-20 C-80,25 -30,55 0,85 C30,55 80,25 80,-20 C80,-70 0,-70 0,-20 Z" fill="url(#fnHeart)" />
        </motion.svg>

        <p className="mt-8 text-[10px] font-light uppercase tracking-[0.55em] text-gold">the end — or just the beginning</p>
        <h2 className="mt-4 font-serif text-[clamp(2rem,7vw,3.2rem)] font-medium italic leading-none text-wine">
          {CONFIG.finale.title}
        </h2>
        <div className="name-display text-gold-grad mt-1 text-[clamp(4rem,17vw,8rem)]">{CONFIG.name}</div>
        <p className="mt-2 max-w-md font-serif text-xl italic text-wine/70">{CONFIG.finale.line}</p>

        <div className="mt-9 flex items-center gap-4 text-gold/70">
          <span className="h-px w-12 bg-gold/40" />
          <span className="text-sm">✦</span>
          <span className="h-px w-12 bg-gold/40" />
        </div>

        <motion.button
          onClick={celebrate}
          whileTap={{ scale: 0.95 }}
          className="group relative mt-9 overflow-hidden rounded-full px-10 py-4 text-[12px] font-light uppercase tracking-[0.38em] text-white shadow-[0_18px_40px_-14px_rgba(194,74,104,.7)]"
          style={{ background: "linear-gradient(110deg,#c2476a,#e5798c 55%,#d9a56a)" }}
        >
          <span className="relative z-10">Celebrate again</span>
          <span
            className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-1000 group-hover:translate-x-full"
            aria-hidden
          />
        </motion.button>
        <p className="mt-3 font-serif text-base italic text-wine/50">one more round of confetti, just because</p>

        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="mt-8 text-[11px] font-light uppercase tracking-[0.4em] text-wine/50 underline-offset-8 hover:text-wine hover:underline"
        >
          back to the start
        </button>
      </motion.div>
    </footer>
  );
}
