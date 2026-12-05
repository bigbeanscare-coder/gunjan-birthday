import { motion } from "framer-motion";
import { CONFIG } from "../config";

export function Splash({ onOpen }: { onOpen: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center px-8 text-center"
      style={{
        background:
          "radial-gradient(70% 55% at 50% 38%, rgba(255,214,222,.85), transparent 70%), radial-gradient(60% 50% at 80% 90%, rgba(255,230,200,.8), transparent 70%), #fff9f4",
      }}
      exit={{ opacity: 0, scale: 1.05, filter: "blur(8px)" }}
      transition={{ duration: 0.9, ease: "easeInOut" }}
    >
      <motion.svg
        width="92"
        height="86"
        viewBox="-90 -66 180 160"
        fill="none"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
      >
        <motion.path
          d="M0,-20 C0,-70 -80,-70 -80,-20 C-80,25 -30,55 0,85 C30,55 80,25 80,-20 C80,-70 0,-70 0,-20 Z"
          stroke="#c9a36a"
          strokeWidth="2.2"
          strokeLinejoin="round"
          initial={{ pathLength: 0, fillOpacity: 0 }}
          animate={{ pathLength: 1, fillOpacity: 0.16 }}
          fill="#e5798c"
          transition={{ pathLength: { duration: 2.4, ease: "easeInOut" }, fillOpacity: { delay: 2, duration: 1.2 } }}
        />
      </motion.svg>

      <motion.p
        className="mt-8 text-[11px] font-light uppercase tracking-[0.55em] text-gold"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 1.2 }}
      >
        a tiny surprise for
      </motion.p>

      <motion.h1
        className="name-display text-rose-grad mt-1 text-[4.4rem] sm:text-[6.4rem]"
        initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ delay: 0.9, duration: 1.3 }}
      >
        {CONFIG.name}
      </motion.h1>

      <motion.button
        onClick={onOpen}
        className="group relative mt-10 overflow-hidden rounded-full border border-gold/60 bg-white/50 px-9 py-3.5 text-[13px] font-light uppercase tracking-[0.4em] text-wine backdrop-blur-md transition-colors hover:bg-white/80"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.6, duration: 1 }}
        whileTap={{ scale: 0.96 }}
      >
        <span className="relative z-10">Tap to begin</span>
        <span
          className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/80 to-transparent transition-transform duration-1000 group-hover:translate-x-full"
          aria-hidden
        />
      </motion.button>

      <motion.p
        className="mt-6 font-serif text-base italic text-wine/55"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.1, duration: 1 }}
      >
        best with sound on ♪
      </motion.p>
    </motion.div>
  );
}
