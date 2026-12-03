"use client";

import { motion, useReducedMotion, useTransform } from "motion/react";
import { useRef } from "react";
import type { PeriodId, TripDay, TripItem } from "@/data/trip";
import { useStory } from "@/i18n/story";
import Photo from "./Photo";
import Reveal from "./Reveal";
import { TONES } from "./tones";
import { useSectionProgress } from "./useSectionProgress";

type Props = {
  day: TripDay;
  /** 旅行中で、この日が「今日」なら現在の時間帯 */
  nowPeriod: PeriodId | null;
  isToday: boolean;
  onOpen: (spotId: string) => void;
  onMap: (day: number) => void;
};

export default function Chapter({ day, nowPeriod, isToday, onOpen, onMap }: Props) {
  const { s, tx } = useStory();
  const n = day.index + 1;
  return (
    <section
      id={`day-${n}`}
      aria-labelledby={`day-${n}-title`}
      data-chapter={n}
      className="scroll-mt-0"
    >
      <Cover day={day} isToday={isToday} />
      {day.periods.map((p, i) => {
        const tone = TONES[p.tone];
        const prev = i > 0 ? day.periods[i - 1].tone : null;
        const isNow = nowPeriod === p.id;
        return (
          <div
            key={p.id}
            className={`${tone.bg} ${tone.text} relative px-6 sm:px-12 ${prev && prev !== p.tone ? "pt-24" : i === 0 ? "pt-20" : "pt-6"} pb-14`}
            data-tone={p.tone}
            data-period={p.id}
            data-dark={tone.dark ? "true" : "false"}
          >
            {/* 色が変わるところは上からなじませる */}
            {prev && prev !== p.tone && (
              <div
                aria-hidden
                className={`pointer-events-none absolute inset-x-0 top-0 h-24 ${TONES[prev].bg} [mask-image:linear-gradient(180deg,#000,transparent)]`}
              />
            )}
            <div className="relative mx-auto max-w-3xl">
              {p.interlude && (
                <Reveal className="mb-16 mt-4">
                  <p className="font-latin text-[11px] tracking-[0.42em] opacity-60">IN MEMORY</p>
                  <p className="font-display mt-5 text-[clamp(19px,5vw,28px)] leading-[1.9]">{tx(p.interlude)}</p>
                </Reveal>
              )}
              <Reveal className="flex items-baseline gap-3" data-anchor>
                <h3 className="font-latin text-[clamp(30px,8vw,46px)] font-light italic leading-none">
                  {s.periods[p.id].en}
                </h3>
                <span className={`text-[13px] ${tone.sub}`}>{s.periods[p.id].local}</span>
                {isToday && isNow && (
                  <span
                    className="font-latin ml-auto rounded-full bg-[var(--accent)] px-3 py-1 text-[10.5px] tracking-[0.25em] text-white"
                    data-testid="now-marker"
                  >
                    ● {s.chapter.now}
                  </span>
                )}
              </Reveal>

              {p.photo && p.tone !== "memorial" && (
                <Reveal className="mt-7">
                  <Photo
                    spotId={p.photo}
                    decorative
                    sizes="(min-width: 768px) 720px, 100vw"
                    className="aspect-[16/10] w-full rounded-[22px]"
                  />
                </Reveal>
              )}
              {p.photo && p.tone === "memorial" && (
                <Reveal className="mt-7">
                  <Photo
                    spotId={p.photo}
                    decorative
                    sizes="(min-width: 768px) 720px, 100vw"
                    className="aspect-[16/9] w-full rounded-[22px] grayscale-[0.55]"
                  />
                </Reveal>
              )}

              <ol className={`mt-8 border-l ${tone.line}`}>
                {p.items.map((it, k) => (
                  <Item key={it.id} item={it} tone={p.tone} delay={k * 0.06} onOpen={onOpen} />
                ))}
              </ol>
            </div>
          </div>
        );
      })}
      <EndOfDay day={day} onMap={onMap} />
    </section>
  );
}

function Cover({ day, isToday }: { day: TripDay; isToday: boolean }) {
  const { s, tx } = useStory();
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const scrollYProgress = useSectionProgress(ref, "through");
  const y = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);
  const n = day.index + 1;
  return (
    <div ref={ref} className="relative h-[92svh] min-h-[540px] overflow-hidden bg-night text-white" data-dark="true">
      <motion.div className="absolute inset-[-10%_0]" style={reduce ? undefined : { y }}>
        <Photo
          spotId={day.cover}
          decorative
          sizes="100vw"
          className={`absolute inset-0 ${day.index === 0 ? "grayscale-[0.25]" : ""}`}
        />
      </motion.div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,8,7,.35)_0%,rgba(10,8,7,0)_35%,rgba(10,8,7,.78)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 px-6 pb-14 sm:px-12">
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <p className="font-latin text-[12px] tracking-[0.42em] text-white/80" data-anchor>
              {s.chapter.label(n)}
              {isToday && (
                <span className="ml-3 rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[10px] tracking-[0.25em]">
                  {s.chapter.today}
                </span>
              )}
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="font-latin mt-4 text-[clamp(64px,20vw,140px)] font-light leading-[0.85]">
              {day.date.slice(8)}
              <span className="ml-3 align-top text-[clamp(14px,3.6vw,20px)] tracking-[0.2em] text-white/75">
                DEC · {tx(day.weekday)}
              </span>
            </p>
          </Reveal>
          <Reveal delay={0.2}>
            <h2 id={`day-${n}-title`} className="font-display mt-5 text-[clamp(28px,7.6vw,52px)] leading-tight">
              {tx(day.theme)}
            </h2>
          </Reveal>
          <Reveal delay={0.3}>
            <p className="mt-4 max-w-xl text-[14.5px] leading-[1.9] text-white/85">{tx(day.lead)}</p>
          </Reveal>
        </div>
      </div>
    </div>
  );
}

function Item({
  item,
  tone,
  delay,
  onOpen,
}: {
  item: TripItem;
  tone: keyof typeof TONES;
  delay: number;
  onOpen: (spotId: string) => void;
}) {
  const { s, tx } = useStory();
  const t = TONES[tone];
  const chip =
    item.status === "fixed"
      ? t.dark
        ? "bg-[#f2ede4] text-navy border-transparent"
        : "bg-night text-paper border-transparent"
      : item.status === "plan"
        ? `${t.chip}`
        : `${t.chip} border-dashed italic`;
  const body = (
    <>
      <span className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex h-6 items-center rounded-full border px-2.5 text-[11px] font-semibold ${chip}`}
          data-status={item.status}
        >
          {s.chapter.status[item.status]}
        </span>
        {item.time && <span className="font-latin text-[13px] tracking-wider opacity-75">{tx(item.time)}</span>}
      </span>
      <span className="font-display mt-2 block text-[19px] leading-snug">{tx(item.title)}</span>
      {item.note && <span className={`mt-1 block text-[13.5px] leading-relaxed ${t.sub}`}>{tx(item.note)}</span>}
    </>
  );
  return (
    <Reveal as="li" delay={delay} className="relative py-4 pl-6">
      <span
        aria-hidden
        className={`absolute -left-[4.5px] top-[1.35rem] h-2 w-2 rounded-full ${
          item.status === "fixed" ? "bg-[var(--accent)]" : t.dark ? "bg-white/50" : "bg-night/30"
        }`}
      />
      {item.spotId ? (
        <button
          type="button"
          onClick={() => onOpen(item.spotId!)}
          className="group block w-full text-left"
          aria-haspopup="dialog"
        >
          {body}
          <span className={`mt-2 inline-block text-[12px] underline decoration-1 underline-offset-4 opacity-70 group-hover:opacity-100`}>
            {s.chapter.details} →
          </span>
        </button>
      ) : (
        <div>{body}</div>
      )}
    </Reveal>
  );
}

function EndOfDay({ day, onMap }: { day: TripDay; onMap: (day: number) => void }) {
  const { s } = useStory();
  const last = day.periods[day.periods.length - 1];
  const t = TONES[last.tone];
  return (
    <div className={`${t.bg} ${t.text} px-6 pb-24 sm:px-12`} data-dark={t.dark ? "true" : "false"}>
      <div className={`mx-auto flex max-w-3xl items-center justify-between border-t ${t.line} pt-6`}>
        <span className="font-latin text-[12px] tracking-[0.35em] opacity-60">END OF DAY 0{day.index + 1}</span>
        <button
          type="button"
          onClick={() => onMap(day.index + 1)}
          className={`min-h-11 rounded-full border px-5 text-[13px] font-medium ${t.chip}`}
        >
          {s.chapter.openMap} →
        </button>
      </div>
    </div>
  );
}
