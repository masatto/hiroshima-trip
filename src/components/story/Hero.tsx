"use client";

import { motion, useReducedMotion, useTransform } from "motion/react";
import { useRef } from "react";
import { DAYS, HOTEL, mapsSearchUrl } from "@/data/trip";
import { STORY, useStory } from "@/i18n/story";
import type { TripPhase } from "@/lib/time";
import Photo from "./Photo";
import { useSectionProgress } from "./useSectionProgress";

type Props = {
  phase: TripPhase | null;
  msLeft: number | null;
  onJump: (target: string, opts?: { day?: number }) => void;
};

export default function Hero({ phase, msLeft, onJump }: Props) {
  const { s, lang } = useStory();
  const other = STORY[lang === "ja" ? "ko" : "ja"];
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const scrollYProgress = useSectionProgress(ref, "pin");

  // 1枚目（宮島）→ 2枚目（広島の街）へのクロスフェードと、文字の入れ替わり
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.16]);
  const img2Opacity = useTransform(scrollYProgress, [0.28, 0.62], [0, 1]);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.25], [1, 0]);
  const titleY = useTransform(scrollYProgress, [0, 0.25], [0, -48]);
  const copyOpacity = useTransform(scrollYProgress, [0.42, 0.66], [0, 1]);
  const copyY = useTransform(scrollYProgress, [0.42, 0.66], [36, 0]);
  const veil = useTransform(scrollYProgress, [0, 0.6, 1], [0.15, 0.42, 0.55]);

  const status = <HeroStatus phase={phase} msLeft={msLeft} onJump={onJump} />;

  if (reduce) {
    return (
      <section id="top" ref={ref} className="relative h-svh min-h-[560px] overflow-hidden bg-night text-white" data-testid="hero" data-dark="true">
        <Photo spotId="itsukushima" priority decorative className="absolute inset-0" sizes="100vw" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,8,7,.45)_0%,rgba(10,8,7,.1)_35%,rgba(10,8,7,.75)_100%)]" />
        <div className="relative flex h-full flex-col justify-end px-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
          <HeroTitle />
          <p className="font-display mt-6 text-[22px] leading-snug" data-testid="hero-copy">
            {s.hero.copy}
          </p>
          <p className="font-display mt-1 text-[14px] text-white/70">{other.hero.copy}</p>
          <div className="mt-7">{status}</div>
        </div>
      </section>
    );
  }

  return (
    <section id="top" ref={ref} className="relative h-[210svh] bg-night text-white" data-testid="hero" data-dark="true">
      <div className="sticky top-0 h-svh min-h-[560px] overflow-hidden">
        <motion.div className="absolute inset-0" style={{ scale: imgScale }}>
          <motion.div
            className="absolute inset-0"
            initial={{ scale: 1.1, opacity: 0.4 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 2.6, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <Photo spotId="itsukushima" priority decorative className="absolute inset-0" sizes="100vw" />
          </motion.div>
          <motion.div className="absolute inset-0" style={{ opacity: img2Opacity }}>
            <Photo spotId="scene-river" decorative className="absolute inset-0" sizes="100vw" />
          </motion.div>
        </motion.div>
        <motion.div className="absolute inset-0 bg-night" style={{ opacity: veil }} />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,8,7,.5)_0%,rgba(10,8,7,0)_30%,rgba(10,8,7,0)_50%,rgba(10,8,7,.78)_100%)]" />

        {/* 1枚目：タイトル・日程・カウントダウン */}
        <motion.div
          className="absolute inset-x-0 bottom-0 px-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-12"
          style={{ opacity: titleOpacity, y: titleY }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.4, delay: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <HeroTitle />
          </motion.div>
          <motion.div
            className="mt-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.2, delay: 1.1 }}
          >
            {status}
          </motion.div>
        </motion.div>

        {/* 2枚目：メインコピー（日韓） */}
        <motion.div
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center"
          style={{ opacity: copyOpacity, y: copyY }}
        >
          <p className="font-latin text-[12px] tracking-[0.42em] text-white/70">HIROSHIMA, MY HOMETOWN</p>
          <p className="font-display mt-6 text-[clamp(30px,8.4vw,64px)] leading-[1.25]" data-testid="hero-copy">
            {s.hero.copy}
          </p>
          <p className="font-display mt-4 text-[clamp(15px,4vw,22px)] text-white/70">{other.hero.copy}</p>
        </motion.div>

        <motion.div
          aria-hidden
          className="absolute bottom-[calc(1.4rem+env(safe-area-inset-bottom))] left-1/2 flex -translate-x-1/2 flex-col items-center gap-2"
          style={{ opacity: titleOpacity }}
        >
          <span className="font-latin text-[10px] tracking-[0.4em] text-white/60">{s.hero.scroll}</span>
          <span className="block h-10 w-px overflow-hidden bg-white/15">
            <span className="scroll-cue block h-full w-full bg-white/80" />
          </span>
        </motion.div>
      </div>
    </section>
  );
}

function HeroTitle() {
  const { s } = useStory();
  return (
    <div>
      <p className="font-latin text-[11px] tracking-[0.38em] text-white/75">{s.hero.kicker}</p>
      <h1 className="font-latin mt-3 text-[clamp(44px,13.5vw,148px)] font-light leading-[0.9] tracking-[0.02em]">
        HIROSHIMA
      </h1>
      <p className="font-latin mt-2 text-[clamp(20px,5.6vw,40px)] font-light italic tracking-[0.06em] text-white/90">
        — Our Story
      </p>
      <p className="font-latin mt-5 text-[12.5px] tracking-[0.22em] text-white/85">{s.hero.dates}</p>
      <p className="mt-1 text-[12.5px] text-white/70">{s.hero.days}</p>
    </div>
  );
}

function HeroStatus({ phase, msLeft, onJump }: Props) {
  const { s, tx } = useStory();
  // マウント前は高さだけ確保（静的HTMLとの差によるちらつきを防ぐ）
  if (!phase) return <div className="h-[76px]" />;

  if (phase.kind === "before") {
    const hours = msLeft ? Math.floor((msLeft % 86_400_000) / 3_600_000) : 0;
    const mins = msLeft ? Math.floor((msLeft % 3_600_000) / 60_000) : 0;
    return (
      <div className="flex items-end gap-5" data-testid="countdown">
        <div>
          <p className="text-[11px] tracking-[0.2em] text-white/70">{s.hero.countdownLabel}</p>
          <p className="font-latin text-[56px] font-light leading-none tracking-tight">
            D-{phase.daysLeft}
          </p>
        </div>
        <div className="pb-1.5 text-[13px] leading-relaxed text-white/80">
          <p>{phase.daysLeft === 1 ? s.hero.tomorrow : s.hero.countdownUnit(phase.daysLeft)}</p>
          {msLeft !== null && msLeft < 86_400_000 * 2 && <p className="text-white/60">{s.hero.countdownDetail(hours, mins)}</p>}
        </div>
      </div>
    );
  }

  if (phase.kind === "during") {
    const day = DAYS[phase.dayIndex];
    return (
      <div data-testid="today">
        <p className="font-latin text-[12px] tracking-[0.3em] text-white/80">
          {s.hero.todayLabel} · DAY 0{day.index + 1} · {day.date.slice(5).replace("-", ".")}
        </p>
        <p className="font-display mt-1 text-[22px]">{tx(day.theme)}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onJump(`day-${day.index + 1}`)}
            className="min-h-11 rounded-full bg-white px-5 text-[13.5px] font-semibold text-night"
          >
            {s.hero.todayPlan}
          </button>
          <button
            type="button"
            onClick={() => onJump("map", { day: day.index + 1 })}
            className="glass min-h-11 rounded-full px-5 text-[13.5px] font-medium"
          >
            {s.hero.todayMap}
          </button>
          <a
            href={mapsSearchUrl(HOTEL.mapQuery)}
            target="_blank"
            rel="noopener noreferrer"
            className="glass inline-flex min-h-11 items-center rounded-full px-5 text-[13.5px] font-medium"
          >
            {s.hero.hotel} ↗
          </a>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="after">
      <p className="font-display text-[26px]">{s.hero.afterTitle}</p>
      <p className="mt-1 text-[14px] text-white/75">{s.hero.afterLine}</p>
    </div>
  );
}
