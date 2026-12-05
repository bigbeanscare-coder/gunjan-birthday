import { useState } from "react";
import { motion } from "framer-motion";

const REASONS = [
  { id: 1, text: "The way you smile when you're shy.", emoji: "😊" },
  { id: 2, text: "How you always know when I need a hug.", emoji: "🤗" },
  { id: 3, text: "Your obsession with small things.", emoji: "✨" },
  { id: 4, text: "The way you say my name.", emoji: "❤️" },
  { id: 5, text: "Your kindness towards everyone.", emoji: "🌸" },
  { id: 6, text: "How you look at me when you think I'm not looking.", emoji: "🥺" },
  { id: 7, text: "Your laugh—it's my favourite sound.", emoji: "🎶" },
  { id: 8, text: "The way you protect us.", emoji: "🛡️" },
  { id: 9, text: "How you make even ordinary days feel like a celebration.", emoji: "🎊" },
  { id: 10, text: "Because you are simply... you.", emoji: "👑" },
];

function Card({ reason }: { reason: typeof REASONS[0] }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div
      className="relative h-44 w-32 cursor-pointer perspective-1000"
      onClick={() => setFlipped(!flipped)}
    >
      <motion.div
        className="relative h-full w-full transition-all duration-500 preserve-3d"
        animate={{ rotateY: flipped ? 180 : 0 }}
      >
        {/* Front */}
        <div className="glass absolute inset-0 flex flex-col items-center justify-center rounded-2xl border-2 border-white/80 p-4 text-center backface-hidden shadow-lg">
          <span className="text-4xl">{reason.id}</span>
          <span className="mt-2 text-[10px] font-light uppercase tracking-widest text-gold">tap me</span>
        </div>

        {/* Back */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border-2 border-rosedeep/30 p-4 text-center backface-hidden shadow-lg"
          style={{
            background: "linear-gradient(135deg, #fff9f4, #f9d9de)",
            transform: "rotateY(180deg)",
          }}
        >
          <span className="text-2xl mb-2">{reason.emoji}</span>
          <p className="font-serif text-sm italic text-wine">{reason.text}</p>
        </div>
      </motion.div>
    </div>
  );
}

export function ReasonsSection() {
  return (
    <section className="relative min-h-svh py-24 px-6 flex flex-col items-center justify-center overflow-hidden">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-center mb-16"
      >
        <p className="text-[10px] font-light uppercase tracking-[0.55em] text-gold">chapter three</p>
        <h2 className="font-serif mt-2 text-[clamp(1.9rem,6vw,3rem)] font-medium italic leading-none text-wine">
          Reasons why I love you
        </h2>
        <p className="mt-3 font-serif text-lg italic text-wine/60">tap the cards to reveal</p>
      </motion.div>

      <div className="flex flex-wrap justify-center gap-4 max-w-2xl mx-auto">
        {REASONS.map((r) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: r.id * 0.1 }}
          >
            <Card reason={r} />
          </motion.div>
        ))}
      </div>
    </section>
  );
}
