"use client";

import { motion, useReducedMotion } from "motion/react";
import { DAYS, HOTEL, SHINKANSEN, trainRoute, trainTime, type TripDay } from "@/data/trip";
import { useApp } from "@/i18n/app";
import type { TripPhase } from "@/lib/time";
import { IconArrow } from "./Icons";
import Photo from "./Photo";

/**
 * Home（旅行前・旅行後）：メインビジュアル、タイトル・日付・カウントダウン、3日間の概要、確定している予定。
 * 旅行期間中は表示しない（Home は当日の LIVE 画面に切り替わる：page.tsx）。
 */

/** その日の主な行き先（写真・紹介のある予定から最大4件、当日決めるものは除く） */
function highlights(day: TripDay, tx: (v: { ja: string; ko: string }) => string) {
  const out: string[] = [];
  for (const p of day.periods)
    for (const it of p.items)
      if (it.spotId && it.status !== "free") {
        const name = tx(it.title).replace(/[（(].*?[）)]/g, "").trim();
        if (!out.includes(name)) out.push(name);
      }
  return out.slice(0, 4);
}

export default function HomeView({ phase, onDay, onStay }: { phase: TripPhase | null; onDay: (n: number) => void; onStay: () => void }) {
  const { t, tx } = useApp();
  const reduce = useReducedMotion();
  const fade = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { delay: 0.06 * i, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const },
        };

  const count =
    phase?.kind === "before"
      ? { big: `D-${phase.daysLeft}`, small: phase.daysLeft === 1 ? t.phase.tomorrow : t.phase.before }
      : phase?.kind === "after"
        ? { big: t.phase.after, small: "" }
        : null;

  return (
    <div data-testid="home">
      {/* メインビジュアル */}
      <section className="relative h-[min(68svh,600px)] min-h-[440px] overflow-hidden bg-night text-white" aria-labelledby="home-title">
        <Photo spotId="itsukushima" decorative priority sizes="100vw" className="absolute inset-0 h-full w-full" credit />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.38)_0%,rgba(0,0,0,0)_26%,rgba(0,0,0,0)_44%,rgba(0,0,0,.72)_100%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto max-w-5xl px-5 pb-7 sm:px-6">
          <motion.p {...fade(0)} className="font-latin text-[11px] font-semibold tracking-[0.28em] text-white/75">
            HIROSHIMA · MIYAJIMA
          </motion.p>
          <motion.h1 {...fade(1)} id="home-title" className="font-latin mt-2 text-[44px] font-semibold leading-[0.95] tracking-[-0.04em] sm:text-[64px]">
            HIROSHIMA
            <br />
            2026
          </motion.h1>
          <motion.div {...fade(2)} className="mt-4 flex items-end justify-between gap-4 border-t border-white/25 pt-3">
            <p className="text-[13px] leading-snug text-white/85">
              <span className="font-latin font-semibold text-white">{t.dates}</span>
              <br />
              {t.nights}
            </p>
            {count && (
              <p className="text-right" data-testid="home-countdown">
                <span className="font-latin block text-[30px] font-semibold leading-none tracking-[-0.03em]">{count.big}</span>
                {count.small && <span className="mt-1 block text-[11.5px] text-white/75">{count.small}</span>}
              </p>
            )}
          </motion.div>
        </div>
      </section>

      <div className="mx-auto max-w-xl px-5 sm:px-0">
        {/* 3日間の概要 */}
        <section className="pt-8" aria-labelledby="home-days">
          <h2 id="home-days" className="font-latin text-[11px] font-semibold tracking-[0.24em] text-ink-2">
            {t.home.itinerary}
          </h2>
          <ol className="mt-3 border-t border-ink-1">
            {DAYS.map((d) => {
              const n = d.index + 1;
              return (
                <li key={d.date} className="border-b border-hair">
                  <button
                    type="button"
                    onClick={() => onDay(n)}
                    className="press flex w-full items-center gap-4 py-4 text-left"
                    data-testid={`home-day-${n}`}
                  >
                    <span className="w-12 flex-none">
                      <span className="font-latin block text-[10.5px] font-semibold tracking-[0.16em] text-ink-2">{t.dayShort(n)}</span>
                      <span className="font-latin mt-0.5 block text-[30px] font-semibold leading-none tracking-[-0.04em]">{d.date.slice(8)}</span>
                      <span className="mt-1 block text-[11.5px] text-ink-2">
                        {tx(d.weekday)}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16.5px] font-semibold leading-snug tracking-[-0.01em]">{tx(d.title)}</span>
                      <span className="mt-1 block text-[12.5px] leading-relaxed text-ink-2">{highlights(d, tx).join(" · ")}</span>
                    </span>
                    <Photo spotId={d.cover} decorative sizes="72px" className="h-[72px] w-[60px] flex-none rounded-[14px]" />
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        {/* 確定している予定 */}
        <section className="pt-8" aria-labelledby="home-fixed">
          <h2 id="home-fixed" className="font-latin text-[11px] font-semibold tracking-[0.24em] text-ink-2">
            {t.home.fixed}
          </h2>
          <dl className="mt-3 border-t border-ink-1 text-[13.5px]" data-testid="home-fixed">
            {[SHINKANSEN.go, SHINKANSEN.back].map((tr, i) => (
              <div key={tr.date} className="flex items-baseline gap-4 border-b border-hair py-3.5">
                <dt className="w-[4.5rem] flex-none text-[12px] text-ink-2">
                  {t.stay.shinkansen}
                  <span className="font-latin block text-ink-1">{tr.date.slice(5).replace("-", ".")}</span>
                </dt>
                <dd className="min-w-0 flex-1">
                  <span className="font-latin block text-[17px] font-semibold tracking-[-0.01em]">{tx(trainTime(tr))}</span>
                  <span className="block text-[12px] text-ink-2">
                    {i === 0 ? t.stay.go : t.stay.back} · {tx(trainRoute(tr))}
                  </span>
                </dd>
              </div>
            ))}
            <div className="flex items-baseline gap-4 border-b border-hair py-3.5">
              <dt className="w-[4.5rem] flex-none text-[12px] text-ink-2">{t.stay.hotel}</dt>
              <dd className="min-w-0 flex-1">
                <span className="block font-semibold">{tx(HOTEL.name)}</span>
                <span className="block text-[12px] text-ink-2">
                  {t.stay.checkIn} {tx(HOTEL.checkIn).split("〜")[0].split("~")[0]} · {t.stay.checkOut} {tx(HOTEL.checkOut)}
                </span>
              </dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={onStay}
            className="press mt-1 flex min-h-12 w-full items-center justify-between text-[13px] font-semibold"
            data-testid="home-stay"
          >
            {t.home.toStay}
            <IconArrow className="h-4 w-4" />
          </button>
        </section>

        <p className="mt-6 text-[11.5px] leading-relaxed text-ink-2">{t.home.liveNote}</p>
      </div>
    </div>
  );
}
