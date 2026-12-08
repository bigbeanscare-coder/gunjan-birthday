import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import QRCode from "qrcode";
import { CONFIG } from "../config";

/**
 * A little "scan me" chapter.
 *
 * The QR code points at CONFIG.videoUrl — put the video wherever you like
 * (a Google Drive / Dropbox share link, a YouTube link, or a file in
 * `public/` such as /video.mp4) and the code updates itself.
 */

/** Turn a normal Google Drive share link into a direct-play video file URL. */
function toPlayableUrl(url: string): string {
  const m = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (m) return `https://drive.google.com/uc?export=download&id=${m[1]}`;
  return url;
}

export function VideoSection() {
  const [qr, setQr] = useState<string>("");

  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(toPlayableUrl(CONFIG.videoUrl), {
      width: 512,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: "#a83454", // rosedeep — matches the theme
        light: "#fff9f4", // warm cream
      },
    })
      .then((url) => {
        if (alive) setQr(url);
      })
      .catch(() => {
        if (alive) setQr("");
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section className="relative min-h-svh px-6 py-24 flex flex-col items-center justify-center overflow-hidden">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-center mb-12"
      >
        <p className="text-[10px] font-light uppercase tracking-[0.55em] text-gold">a little surprise</p>
        <h2 className="font-serif mt-2 text-[clamp(1.9rem,6vw,3rem)] font-medium italic leading-none text-wine">
          One more thing…
        </h2>
        <p className="mt-3 font-serif text-lg italic text-wine/60">scan to watch</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="relative"
      >
        {/* soft glow behind the card */}
        <div
          className="pointer-events-none absolute -inset-6 rounded-[36px] blur-2xl"
          style={{ background: "radial-gradient(closest-side, rgba(229,121,140,.35), transparent)" }}
        />

        <div
          className="relative rounded-[28px] p-6 sm:p-8"
          style={{
            background: "linear-gradient(160deg,#fffdf8,#fff4ee 60%,#ffe9ec)",
            boxShadow:
              "0 30px 60px -24px rgba(74,34,48,.45), 0 0 0 1px rgba(201,163,106,.35), inset 0 1px 0 rgba(255,255,255,.7)",
          }}
        >
          {/* gold corner flourishes */}
          <span className="absolute left-3 top-3 h-5 w-5 rounded-tl-xl border-l-2 border-t-2 border-gold/50" />
          <span className="absolute right-3 top-3 h-5 w-5 rounded-tr-xl border-r-2 border-t-2 border-gold/50" />
          <span className="absolute bottom-3 left-3 h-5 w-5 rounded-bl-xl border-b-2 border-l-2 border-gold/50" />
          <span className="absolute bottom-3 right-3 h-5 w-5 rounded-br-xl border-b-2 border-r-2 border-gold/50" />

          <div className="rounded-2xl bg-white/70 p-3 shadow-inner">
            {qr ? (
              <img
                src={qr}
                alt="Scan to watch the surprise video"
                width={220}
                height={220}
                className="h-[200px] w-[200px] sm:h-[220px] sm:w-[220px]"
                style={{ imageRendering: "pixelated" }}
              />
            ) : (
              <div className="grid h-[200px] w-[200px] place-items-center text-center font-serif text-sm italic text-wine/50 sm:h-[220px] sm:w-[220px]">
                preparing…
              </div>
            )}
          </div>

          <p className="mt-5 text-center font-serif text-base italic text-wine/70">
            point your camera here
          </p>
          <p className="mt-1 text-center text-[9px] font-light uppercase tracking-[0.35em] text-gold">
            made with love
          </p>
        </div>
      </motion.div>
    </section>
  );
}