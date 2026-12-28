"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

const MOODS = [
  {
    index: "01",
    label: "Late night",
    caption: "Neon-lit, slow-burn",
    query: "late night drive playlist",
    tone: "bg-ink text-paper",
  },
  {
    index: "02",
    label: "Lo-fi focus",
    caption: "Beats for deep work",
    query: "lofi beats to study and relax",
    tone: "bg-cobalt text-paper",
  },
  {
    index: "03",
    label: "Afrobeats",
    caption: "Move something",
    query: "afrobeats hits 2026",
    tone: "bg-mustard text-ink",
  },
  {
    index: "04",
    label: "Bollywood",
    caption: "Big feelings only",
    query: "bollywood romantic hits",
    tone: "bg-vermilion text-paper",
  },
  {
    index: "05",
    label: "Rock anthems",
    caption: "Windows down",
    query: "rock anthems classics",
    tone: "bg-leaf text-paper",
  },
  {
    index: "06",
    label: "Jazz lounge",
    caption: "Slow sips, soft horns",
    query: "jazz lounge classics",
    tone: "bg-rose text-ink",
  },
] as const;

export default function MoodGrid({
  onPick,
}: {
  onPick: (query: string) => void;
}) {
  return (
    <section className="mt-10">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="label-mono text-vermilion">Start with a mood</p>
          <h2 className="mt-1.5 font-serif text-3xl leading-none tracking-tight text-ink sm:text-4xl">
            Pick a feeling.
          </h2>
        </div>
        <p className="label-mono hidden text-ink-soft sm:block">
          Six ways in
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {MOODS.map((mood, index) => (
          <motion.button
            key={mood.label}
            type="button"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 + index * 0.05, duration: 0.4 }}
            whileHover={{ y: -4 }}
            onClick={() => onPick(mood.query)}
            className={`group relative overflow-hidden rounded-2xl border-2 border-ink p-4 text-left transition-shadow hover:shadow-[6px_6px_0_0_#15130f] sm:p-5 ${mood.tone}`}
          >
            <div className="flex items-start justify-between">
              <span className="font-mono text-[10px] tracking-[0.25em] opacity-60">
                {mood.index}
              </span>
              <ArrowUpRight className="h-5 w-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </div>
            <p className="mt-10 font-serif text-[1.7rem] leading-none tracking-tight sm:mt-12 sm:text-3xl">
              {mood.label}
            </p>
            <p className="mt-1.5 text-[11px] opacity-70">{mood.caption}</p>
          </motion.button>
        ))}
      </div>
    </section>
  );
}
