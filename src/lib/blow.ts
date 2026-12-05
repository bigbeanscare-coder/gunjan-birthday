/**
 * Microphone "blow" detector.
 * Calls onLevel(level 0..1, dtSeconds) every animation frame while the mic is live.
 */
export type BlowResult = { stop: () => void } | { error: "denied" | "unsupported" };

export async function startBlowDetector(onLevel: (level: number, dt: number) => void): Promise<BlowResult> {
  if (!navigator.mediaDevices?.getUserMedia) return { error: "unsupported" };
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch {
    return { error: "denied" };
  }

  const AC: typeof AudioContext =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  ctx.resume().catch(() => {});
  const src = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.2;
  src.connect(analyser);

  const buf = new Float32Array(analyser.fftSize);
  let raf = 0;
  let last = performance.now();
  let floor = 0.012;
  let stopped = false;

  const loop = (now: number) => {
    if (stopped) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    analyser.getFloatTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    const rms = Math.sqrt(sum / buf.length);
    // slowly follow the room's noise floor (only upwards slowly, downwards quickly)
    floor = rms < floor ? floor * 0.9 + rms * 0.1 : floor * 0.998 + Math.min(rms, floor * 2) * 0.002;
    const gate = Math.max(0.045, floor * 3.2);
    const level = Math.min(1, Math.max(0, (rms - gate) / 0.16));
    onLevel(level, dt);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    stop: () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((t) => t.stop());
      ctx.close().catch(() => {});
    },
  };
}
