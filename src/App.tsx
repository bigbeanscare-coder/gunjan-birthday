import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Ambient } from "./components/Ambient";
import { CakeSection } from "./components/CakeSection";
import { Finale } from "./components/Finale";
import { GiftSection } from "./components/GiftSection";
import { Hero, type Stage } from "./components/Hero";
import { MemoryTree } from "./components/MemoryTree";
import { MusicToggle } from "./components/MusicToggle";
import { ReasonsSection } from "./components/Reasons";
import { Splash } from "./components/Splash";
import { VideoSection } from "./components/VideoSection";
import { audio } from "./lib/audio";
import { sparkleTap } from "./lib/confetti";

export default function App() {
  const [stage, setStage] = useState<Stage>("splash");

  // always begin at the very top
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, []);

  // the page can't scroll until the heart has been struck
  useEffect(() => {
    const locked = stage !== "revealed";
    const el = document.documentElement;
    el.style.overflow = locked ? "hidden" : "";
    document.body.style.overflow = locked ? "hidden" : "";
    document.body.style.touchAction = locked ? "none" : "";
    return () => {
      el.style.overflow = "";
      document.body.style.overflow = "";
      document.body.style.touchAction = "";
    };
  }, [stage]);

  // tiny sparkle wherever she taps
  useEffect(() => {
    let last = 0;
    const onDown = (e: PointerEvent) => {
      const now = performance.now();
      if (now - last < 160) return;
      last = now;
      sparkleTap(e.clientX, e.clientY);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);

  const begin = () => {
    audio.start();
    setStage("play");
  };

  return (
    <>
      <Ambient />
      <MusicToggle />
      <AnimatePresence>{stage === "splash" && <Splash key="splash" onOpen={begin} />}</AnimatePresence>

      <main>
        <Hero stage={stage} onArrowsDone={() => setStage("revealed")} />
        <MemoryTree />
        <ReasonsSection />
        <GiftSection />
        <VideoSection />
        <CakeSection />
        <Finale />
      </main>
    </>
  );
}
