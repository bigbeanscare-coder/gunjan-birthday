import confetti from "canvas-confetti";

const COLORS = ["#E5798C", "#F4B6BF", "#C9A36A", "#F3E3C7", "#FFFFFF", "#B8C7A9", "#D9A5C9", "#F7D774", "#C2476A"];
const GOLD = ["#C9A36A", "#E9C98F", "#F7E3B5", "#FFFFFF", "#F4B6BF"];

let heartShape: confetti.Shape | null = null;
function heart(): confetti.Shape | "circle" {
  try {
    if (!heartShape) {
      heartShape = confetti.shapeFromPath({
        path: "M167 72c19,-38 37,-56 75,-56 42,0 76,33 76,75 0,76 -76,151 -151,227 -76,-76 -151,-151 -151,-227 0,-42 33,-75 75,-75 38,0 57,18 76,56z",
      });
    }
    return heartShape;
  } catch {
    return "circle";
  }
}

const rel = (x: number, y: number) => ({ x: x / window.innerWidth, y: y / window.innerHeight });

/** tiny sparkle where she taps */
export function sparkleTap(x: number, y: number) {
  confetti({
    particleCount: 6,
    spread: 70,
    startVelocity: 13,
    scalar: 0.5,
    gravity: 0.6,
    ticks: 50,
    decay: 0.9,
    origin: rel(x, y),
    colors: GOLD,
    shapes: ["star", "circle"],
    zIndex: 200,
  });
}

/** hearts + sparkles bursting out of the arrow-struck heart */
export function heartBurst(x: number, y: number) {
  const origin = rel(x, y);
  const h = heart();
  const base = { origin, zIndex: 300, colors: ["#E5798C", "#F4B6BF", "#C2476A", "#F7D774", "#FFFFFF"] };
  confetti({ ...base, particleCount: 60, spread: 360, startVelocity: 38, scalar: 2, shapes: [h], ticks: 220, gravity: 0.7 });
  confetti({ ...base, particleCount: 90, spread: 360, startVelocity: 30, scalar: 0.9, shapes: ["star", "circle"], ticks: 240, gravity: 0.6, colors: GOLD });
}

export function goldPuff(x: number, y: number) {
  confetti({
    origin: rel(x, y),
    particleCount: 70,
    spread: 90,
    startVelocity: 28,
    scalar: 0.8,
    ticks: 140,
    gravity: 0.8,
    colors: GOLD,
    shapes: ["star", "circle"],
    zIndex: 300,
  });
}

export function smallPop() {
  const h = heart();
  confetti({ particleCount: 55, spread: 80, startVelocity: 42, origin: { x: 0.5, y: 0.7 }, colors: COLORS, scalar: 1.1, ticks: 200, zIndex: 300, shapes: ["circle", "square", "star", h] });
}

/** The big one — rich, layered, long-lasting */
export function richConfetti() {
  const h = heart();
  const base = { colors: COLORS, zIndex: 300, disableForReducedMotion: false };

  // centre boom
  confetti({ ...base, particleCount: 200, spread: 360, startVelocity: 52, origin: { x: 0.5, y: 0.55 }, scalar: 1.15, ticks: 280, shapes: ["circle", "square", "star", h] });
  setTimeout(() => {
    confetti({ ...base, particleCount: 120, spread: 120, startVelocity: 58, angle: 90, origin: { x: 0.5, y: 0.95 }, scalar: 1.3, ticks: 320, gravity: 0.9 });
  }, 250);

  // side cannons
  let n = 0;
  const cannons = window.setInterval(() => {
    confetti({ ...base, particleCount: 14, angle: 58, spread: 62, startVelocity: 64, origin: { x: 0, y: 0.92 }, scalar: 1.15, ticks: 340, gravity: 0.9, shapes: ["circle", "square", "star"] });
    confetti({ ...base, particleCount: 14, angle: 122, spread: 62, startVelocity: 64, origin: { x: 1, y: 0.92 }, scalar: 1.15, ticks: 340, gravity: 0.9, shapes: ["circle", "square", "star"] });
    if (++n > 24) window.clearInterval(cannons);
  }, 110);

  // golden rain
  let r = 0;
  const rain = window.setInterval(() => {
    confetti({
      ...base,
      colors: GOLD,
      particleCount: 9,
      angle: 90,
      spread: 170,
      startVelocity: 16,
      gravity: 0.45,
      drift: (Math.random() - 0.5) * 1.2,
      origin: { x: Math.random(), y: -0.05 },
      scalar: 0.95,
      ticks: 460,
      shapes: ["star", "circle", h],
    });
    if (++r > 40) window.clearInterval(rain);
  }, 130);
}
