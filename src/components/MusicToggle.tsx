import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { audio } from "../lib/audio";

export function MusicToggle() {
  const snap = useSyncExternalStore(audio.subscribe, audio.getSnapshot);
  return (
    <AnimatePresence>
      {snap.started && (
        <motion.button
          key="music"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => audio.toggle()}
          aria-label={snap.muted ? "Unmute music" : "Mute music"}
          className="glass fixed right-4 z-[70] grid h-11 w-11 place-items-center rounded-full text-wine/80"
          style={{ top: "calc(env(safe-area-inset-top, 0px) + 14px)" }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" fillOpacity=".15" />
            {snap.muted ? (
              <>
                <path d="M16 9.5l5 5" />
                <path d="M21 9.5l-5 5" />
              </>
            ) : (
              <>
                <path d="M15.5 9a4 4 0 010 6" />
                <path d="M18 6.5a7.5 7.5 0 010 11" />
              </>
            )}
          </svg>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
