"use client";

import { motion, useReducedMotion } from "motion/react";
import { TRAIN_ROUTES, trainRoute, type TripDay } from "@/data/trip";
import { timeLabel } from "@/lib/plan/select";
import { useTrip } from "@/lib/plan/store";
import { useApp } from "@/i18n/app";
import { assetPath } from "@/lib/assetPath";
import type { TripPhase } from "@/lib/time";
import { CHAPTERS, ENDING, HERO, HOME_MESSAGE, MEMORY_PHOTOS } from "@/data/romance";
import { IconArrow } from "./Icons";
import LoveLetter, { OPEN_LETTER_EVENT } from "./LoveLetter";
import Photo from "./Photo";

/**
 * Home（旅行前・旅行後）：タイトル・ポラロイド・日付・カウントダウン、ひとこと、3日間（Chapter）、隠しラブレター、確定している予定。
 * 旅行後はエンディングと（追加されていれば）二人の写真を表示。文章は data/romance.ts。
 * 旅行期間中は表示しない（Home は当日の LIVE 画面に切り替わる：page.tsx）。
 */

/** その日の主な行き先（写真・紹介のある予定から最大4件、当日決めるものは除く） */
function highlights(day: TripDay, tx: (v: { ja: string; ko: string }) => string) {
  const out: string[] = [];
  for (const p of day.periods)
    for (const it of p.items)
      if (it.spotId && it.status !== "free" && it.state !== "cancelled") {
        const name = tx(it.title).replace(/[（(].*?[）)]/g, "").trim();
        if (!out.includes(name)) out.push(name);
      }
  return out.slice(0, 4);
}

export default function HomeView({ phase, onDay, onStay }: { phase: TripPhase | null; onDay: (n: number) => void; onStay: () => void }) {
  const { t, tx, lang } = useApp();
  const { days: DAYS, priv, plan } = useTrip();
  const reduce = useReducedMotion();
  const after = phase?.kind === "after";
  // 確定している予定：新幹線（時刻は非公開情報）とホテル（名前は非公開情報）
  const trains = (
    [
      ["train-go", TRAIN_ROUTES.go, priv?.trains.go, t.stay.go],
      ["train-back", TRAIN_ROUTES.back, priv?.trains.back, t.stay.back],
    ] as const
  ).filter(([ref]) => plan.items.some((i) => i.privateRef === ref && i.placement === "scheduled" && i.state !== "cancelled"));
  const checkIn = priv?.hotel.checkIn || plan.items.find((i) => i.id === "d1-checkin")?.start || "";
  const checkOut = priv?.hotel.checkOut || plan.items.find((i) => i.id === "d3-checkout")?.end || "";
  const fade = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { delay: 0.08 * i, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] as const },
        };
  /** スクロールして見えたときにふわっと出す */
  const reveal = reduce
    ? {}
    : {
        initial: { opacity: 0, y: 14 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: "0px 0px -40px 0px" },
        transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] as const },
      };

  const count =
    phase?.kind === "before"
      ? { big: `D-${phase.daysLeft}`, small: phase.daysLeft === 1 ? t.phase.tomorrow : t.phase.before }
      : after
        ? { big: "Our three days.", small: t.phase.after }
        : null;

  return (
    <div data-testid="home" className="bg-canvas">
      {/* タイトル＋ポラロイド */}
      <section
        className="relative overflow-hidden bg-[radial-gradient(120%_70%_at_50%_0%,#f6e7e4_0%,#faf5ee_62%)] px-5 pb-7 pt-[calc(env(safe-area-inset-top)+3.5rem)] text-center"
        aria-labelledby="home-title"
      >
        <motion.p {...fade(0)} className="f-script text-[22px] leading-none text-rose-text">
          {HERO.kicker}
        </motion.p>
        <motion.h1
          {...fade(1)}
          id="home-title"
          className="f-serif mt-2 text-[42px] font-medium italic leading-[0.98] text-ink-1 sm:text-[60px]"
        >
          {HERO.title[0]}
          <br />
          {HERO.title[1]}
        </motion.h1>
        <motion.div {...fade(2)} className="mt-3 space-y-0.5 text-[13px] leading-relaxed text-ink-2">
          <p lang="ko" className={lang === "ko" ? "text-ink-1" : ""}>{HERO.subtitle.ko}</p>
          <p lang="ja" className={lang === "ja" ? "text-ink-1" : ""}>{HERO.subtitle.ja}</p>
        </motion.div>

        <motion.figure
          {...(reduce
            ? {}
            : {
                initial: { opacity: 0, y: 18, rotate: 0 },
                animate: { opacity: 1, y: 0, rotate: -2.5 },
                transition: { delay: 0.3, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] as const },
              })}
          style={reduce ? { rotate: -2.5 } : undefined}
          className="polaroid mx-auto mt-6 w-[min(58vw,236px,32svh)] [@media(max-height:620px)]:mt-4 [@media(max-height:620px)]:w-[40vw]"
        >
          <Photo spotId="itsukushima" decorative priority sizes="300px" className="aspect-square w-full" credit />
          <figcaption className="f-script whitespace-nowrap py-2 text-[17px] text-ink-2 [@media(max-height:620px)]:py-1 [@media(max-height:620px)]:text-[13px]">{HERO.polaroidCaption}</figcaption>
        </motion.figure>

        <motion.div
          {...fade(4)}
          className="mx-auto mt-6 flex max-w-sm items-end justify-between gap-4 border-t border-ink-1/15 pt-3 text-left"
        >
          <p className="text-[13px] leading-snug text-ink-2">
            <span className="font-latin font-semibold text-ink-1">{t.dates}</span>
            <br />
            {t.nights}
          </p>
          {count && (
            <p className="text-right" data-testid="home-countdown">
              <span
                className={
                  after
                    ? "f-serif block text-[24px] font-medium italic leading-none text-ink-1"
                    : "font-latin block text-[30px] font-semibold leading-none tracking-[-0.03em] text-ink-1"
                }
              >
                {count.big}
              </span>
              {count.small && <span className="mt-1 block text-[12.5px] text-ink-2">{count.small}</span>}
            </p>
          )}
        </motion.div>
        {/* 手紙へのショートカット（封筒の位置はそのまま。ここからはスクロールして開く） */}
        <motion.div {...fade(5)} className="mx-auto mt-2 flex max-w-sm justify-end">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(OPEN_LETTER_EVENT))}
            className="hit press inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-[12.5px] font-medium text-rose-text [--hit:-9px_-4px]"
            data-testid="letter-shortcut"
          >
            {/* 小さな封筒 */}
            <svg viewBox="0 0 16 12" className="h-[11px] w-[14px] flex-none" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden>
              <rect x="0.75" y="0.75" width="14.5" height="10.5" rx="1.5" />
              <path d="M1 1.5 8 6.6 15 1.5" />
            </svg>
            <span className="underline decoration-rose/40 underline-offset-4">{t.home.letterShortcut}</span>
          </button>
        </motion.div>
      </section>

      <div className="mx-auto max-w-xl px-5 sm:px-0">
        {/* 旅行後：エンディング */}
        {after && (
          <motion.section {...reveal} className="pt-8 text-center" data-testid="home-ending">
            <h2 className="f-serif text-[30px] font-medium italic leading-tight text-ink-1">{ENDING.title}</h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">
              <span className="heart-beat mr-1 text-rose">♡</span>
              {tx(ENDING.message)}
            </p>
          </motion.section>
        )}

        {/* 旅行後：二人の写真（実際の写真を追加したときだけ表示） */}
        {after && MEMORY_PHOTOS.length > 0 && (
          <section className="pt-8" aria-labelledby="home-memories" data-testid="home-memories">
            <h2 id="home-memories" className="font-latin text-[12px] font-semibold tracking-[0.24em] text-ink-2">
              {t.home.memories}
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-4">
              {MEMORY_PHOTOS.map((m, i) => (
                <li key={m.src} className="polaroid" style={{ rotate: `${i % 2 ? 1.5 : -1.5}deg` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={assetPath(m.src)} alt={tx(m.caption)} loading="lazy" className="aspect-square w-full object-cover" />
                  <p className="py-2 text-center text-[12px] text-ink-2">
                    {tx(m.caption)} <span className="font-latin text-ink-3">{m.date.slice(5).replace("-", ".")}</span>
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ひとこと */}
        {!after && (
          <motion.blockquote {...reveal} className="pt-9 text-center" data-testid="home-message">
            <span className="f-serif block text-[34px] leading-none text-rose" aria-hidden>
              “
            </span>
            <p className="-mt-2 text-[15px] leading-[1.9] text-ink-1">{tx(HOME_MESSAGE)}</p>
          </motion.blockquote>
        )}

        {/* 3日間（Chapter） */}
        <section className="pt-9" aria-labelledby="home-days">
          <h2 id="home-days" className="font-latin text-[12px] font-semibold tracking-[0.24em] text-ink-2">
            {after ? t.home.revisit : t.home.itinerary}
          </h2>
          <ol className="mt-3 border-t border-ink-1">
            {DAYS.map((d) => {
              const n = d.index + 1;
              const ch = CHAPTERS[d.index];
              return (
                <motion.li {...reveal} key={d.date} className="border-b border-hair">
                  <button
                    type="button"
                    onClick={() => onDay(n)}
                    className="press flex w-full items-center gap-4 py-4 text-left"
                    data-testid={`home-day-${n}`}
                  >
                    <span className="w-12 flex-none">
                      <span className="font-latin block text-[12px] font-semibold tracking-[0.12em] text-rose-text">
                        CH.{String(n).padStart(2, "0")}
                      </span>
                      <span className="font-latin mt-0.5 block text-[30px] font-semibold leading-none tracking-[-0.04em]">
                        {d.date.slice(8)}
                      </span>
                      <span className="mt-1 block text-[12.5px] text-ink-2">{tx(d.weekday)}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      {ch && (
                        <span className="f-serif block text-[18px] italic leading-tight text-ink-1" data-testid="home-chapter-title">
                          {ch.title}
                        </span>
                      )}
                      <span className="mt-1 block text-[15px] font-semibold leading-snug tracking-[-0.01em]">{tx(d.title)}</span>
                      <span className="mt-0.5 block text-[12.5px] leading-relaxed text-ink-2">{highlights(d, tx).join(" · ")}</span>
                    </span>
                    <Photo spotId={d.cover} decorative sizes="72px" className="h-[72px] w-[60px] flex-none rounded-[14px]" />
                  </button>
                </motion.li>
              );
            })}
          </ol>
        </section>

        {/* 隠しラブレター */}
        <LoveLetter />

        {/* 確定している予定 */}
        <section className="pt-10" aria-labelledby="home-fixed">
          <h2 id="home-fixed" className="font-latin text-[12px] font-semibold tracking-[0.24em] text-ink-2">
            {t.home.fixed}
          </h2>
          <dl className="mt-3 border-t border-ink-1 text-[13.5px]" data-testid="home-fixed">
            {trains.map(([ref, tr, info, label]) => {
              const time = timeLabel(info?.dep, info?.arr, true);
              return (
                <div key={ref} className="flex items-baseline gap-4 border-b border-hair py-3.5">
                  <dt className="w-[4.5rem] flex-none text-[12px] text-ink-2">
                    {t.stay.shinkansen}
                    <span className="font-latin block text-ink-1">{tr.date.slice(5).replace("-", ".")}</span>
                  </dt>
                  <dd className="min-w-0 flex-1">
                    {time ? (
                      <span className="font-latin block text-[17px] font-semibold tracking-[-0.01em]">{tx(time)}</span>
                    ) : (
                      <span className="block text-[13.5px] text-ink-3">{t.stay.timeUnregistered}</span>
                    )}
                    <span className="block text-[12px] text-ink-2">
                      {label} · {tx(trainRoute(tr))}
                    </span>
                  </dd>
                </div>
              );
            })}
            <div className="flex items-baseline gap-4 border-b border-hair py-3.5">
              <dt className="w-[4.5rem] flex-none text-[12px] text-ink-2">{t.stay.hotel}</dt>
              <dd className="min-w-0 flex-1">
                <span className="block font-semibold">{priv?.hotel.name || t.stay.hotelUnregistered}</span>
                <span className="block text-[12px] text-ink-2">
                  {t.stay.checkIn} {checkIn.split(/[〜~]/)[0]} · {t.stay.checkOut} {checkOut}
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

        {!after && <p className="mt-6 text-[12.5px] leading-relaxed text-ink-2">{t.home.liveNote}</p>}
      </div>
    </div>
  );
}
