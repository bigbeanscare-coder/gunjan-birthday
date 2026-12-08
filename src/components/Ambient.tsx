import { useMemo } from "react";

/** Soft pastel aurora, drifting gold dust and a whisper of paper grain — fixed behind everything */
export function Ambient() {
  const dust = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        size: 2 + Math.random() * 4,
        delay: Math.random() * 6,
        dur: 5 + Math.random() * 6,
        float: 6 + Math.random() * 8,
        rose: Math.random() > 0.55,
      })),
    []
  );

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <div className="aurora absolute inset-0" />
      {dust.map((d) => (
        <span
          key={d.id}
          className="absolute rounded-full anim-floaty"
          style={{
            left: `${d.left}%`,
            top: `${d.top}%`,
            width: d.size,
            height: d.size,
            background: d.rose ? "#f2a6b4" : "#d9b77a",
            opacity: 0.5,
            animationDuration: `${d.float}s`,
            animationDelay: `${d.delay}s`,
            filter: "blur(0.5px)",
          }}
        >
          <span
            className="block h-full w-full rounded-full anim-twinkle"
            style={{ background: "inherit", animationDuration: `${d.dur}s`, animationDelay: `${d.delay}s` }}
          />
        </span>
      ))}
      <div className="grain absolute inset-0" />
    </div>
  );
}
