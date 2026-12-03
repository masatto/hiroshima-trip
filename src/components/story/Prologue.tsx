"use client";

import { DAYS } from "@/data/trip";
import { useStory } from "@/i18n/story";
import Photo from "./Photo";
import Reveal from "./Reveal";

export default function Prologue({ onJump, todayIndex }: { onJump: (id: string) => void; todayIndex: number | null }) {
  const { s, tx } = useStory();
  return (
    <section id="prologue" className="bg-paper px-6 pb-24 pt-28 sm:px-12" aria-labelledby="prologue-title">
      <div className="mx-auto max-w-3xl">
        <Reveal>
          <p className="font-latin text-[11px] tracking-[0.42em] text-fog" data-anchor>
            {s.prologue.label}
          </p>
        </Reveal>
        <h2 id="prologue-title" className="font-display mt-8 text-[clamp(24px,6.4vw,44px)] leading-[1.6] text-night">
          {s.prologue.body.map((line, i) => (
            <Reveal as="span" key={i} delay={0.12 * i} className="block">
              {line}
            </Reveal>
          ))}
        </h2>
        <Reveal delay={0.3}>
          <p className="mt-8 max-w-xl text-[15px] leading-[1.95] text-graphite">{s.prologue.sub}</p>
        </Reveal>

        <Reveal className="mt-16 border-t border-night/10 pt-8">
          <p className="font-latin text-[11px] tracking-[0.42em] text-fog">{s.prologue.rulesLabel}</p>
          <ol className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
            {s.prologue.rules.map((r, i) => (
              <li key={i} className="text-[14px] leading-snug text-night">
                <span className="font-latin block text-[22px] font-light italic text-[var(--accent)]">0{i + 1}</span>
                {r}
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal className="mt-16">
          <p className="font-latin text-[11px] tracking-[0.42em] text-fog">{s.prologue.chaptersLabel}</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-3" data-testid="chapter-index">
            {DAYS.map((d) => (
              <li key={d.index}>
                <a
                  href={`#day-${d.index + 1}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onJump(`day-${d.index + 1}`);
                  }}
                  className="group relative flex h-28 items-end overflow-hidden rounded-2xl text-white sm:h-44"
                >
                  <Photo spotId={d.cover} decorative sizes="(min-width: 640px) 33vw, 100vw" className="absolute inset-0 transition-transform duration-700 group-hover:scale-105" />
                  <span className="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,8,7,.72),rgba(10,8,7,.15))] sm:bg-[linear-gradient(0deg,rgba(10,8,7,.75),rgba(10,8,7,0)_70%)]" />
                  <span className="relative p-4">
                    <span className="font-latin block text-[11px] tracking-[0.3em] text-white/80">
                      {s.chapter.label(d.index + 1)} · {d.date.slice(5).replace("-", ".")}
                      {todayIndex === d.index && (
                        <span className="ml-2 rounded-full bg-[var(--accent)] px-2 py-0.5 text-[9.5px] text-white">
                          {s.chapter.today}
                        </span>
                      )}
                    </span>
                    <span className="font-display mt-1 block text-[19px]">{tx(d.theme)}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
