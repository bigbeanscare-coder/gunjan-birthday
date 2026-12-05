import { useEffect, type RefObject } from "react";
import { useMotionValue, type MotionValue } from "framer-motion";

/**
 * Tracks how far a tall "sticky" section has been scrolled.
 *  - px:       pixels scrolled inside the section (0 when its top touches the viewport top)
 *  - progress: 0 → 1 across the sticky travel (section height − viewport height)
 */
export function useSectionScroll(ref: RefObject<HTMLElement | null>): {
  px: MotionValue<number>;
  progress: MotionValue<number>;
} {
  const px = useMotionValue(0);
  const progress = useMotionValue(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      const range = Math.max(1, el.offsetHeight - window.innerHeight);
      px.set(-top);
      progress.set(Math.min(1, Math.max(0, -top / range)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onScroll) : null;
    if (ro && ref.current) ro.observe(ref.current);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      ro?.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, px, progress]);

  return { px, progress };
}
