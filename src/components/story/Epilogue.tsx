"use client";

import Link from "next/link";
import { useStory } from "@/i18n/story";
import type { TripPhase } from "@/lib/time";
import Photo from "./Photo";
import Reveal from "./Reveal";

export default function Epilogue({ phase }: { phase: TripPhase | null }) {
  const { s } = useStory();
  const line = !phase || phase.kind === "before" ? s.epilogue.before : phase.kind === "during" ? s.epilogue.during : s.epilogue.after;
  return (
    <footer id="epilogue" className="relative overflow-hidden bg-night text-paper" data-dark="true">
      <div className="relative h-[70svh] min-h-[420px]">
        <Photo spotId="scene-torii-night" decorative sizes="100vw" className="absolute inset-0 opacity-70" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#14110f_0%,rgba(20,17,15,.2)_40%,#14110f_100%)]" />
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <Reveal>
            <p className="font-latin text-[11px] tracking-[0.42em] text-white/60" data-anchor>
              EPILOGUE
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <p className="font-latin mt-6 text-[clamp(34px,10vw,72px)] font-light italic leading-tight" data-testid="epilogue-line">
              {line}
            </p>
          </Reveal>
          <Reveal delay={0.3}>
            <p className="font-display mt-4 text-[17px] text-white/80">{s.hero.copy}</p>
          </Reveal>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:px-12">
        <p className="text-[12px] leading-relaxed text-white/55">{s.epilogue.info}</p>
        <nav className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-[13px]" aria-label="links">
          <Link href="/hearing/" className="text-white/80 underline decoration-white/30 underline-offset-4" data-testid="link-hearing">
            {s.epilogue.hearing}
          </Link>
          <Link href="/credits/" className="text-white/80 underline decoration-white/30 underline-offset-4" data-testid="link-credits">
            {s.epilogue.credits}
          </Link>
        </nav>
        <p className="font-latin mt-10 text-[11px] tracking-[0.3em] text-white/35">HIROSHIMA — OUR STORY · 2026</p>
      </div>
    </footer>
  );
}
