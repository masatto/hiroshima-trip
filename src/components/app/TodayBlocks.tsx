"use client";

import { DAILY_MESSAGES } from "@/data/romance";
import { motion, useReducedMotion } from "motion/react";
import { FERRY_DATE, FERRY_OPERATORS, ferryMinutes, ferryStatus } from "@/data/ferry";
import { TIDE_DATE, TIDE_DAYS, tideAt } from "@/data/tide";
import { getPlace } from "@/data/places";
import { directionsUrl, type PeriodId, type TripDay } from "@/data/trip";
import { liveState, type LiveEntry } from "@/lib/plan/live";
import { hotelQuery } from "@/lib/plan/select";
import { useTrip } from "@/lib/plan/store";
import { setState } from "@/lib/plan/ops";
import { usePlannerText } from "@/i18n/planner";
import { openEditor } from "@/components/planner/bus";
import { quickApply } from "@/components/planner/actions";
import { useApp } from "@/i18n/app";
import { useOnline } from "@/lib/online";
import { hmToMin, minToHm } from "@/lib/time";
import type { DayWeather } from "@/lib/weather";
import { IconArrow, IconFerry, IconHome, IconSearch, IconTide, IconTram } from "./Icons";
import { TideSpark } from "./TideView";
import WeatherRow from "./Weather";

export type Tool = { kind: "tide" } | { kind: "ferry"; dir?: "toIsland" | "toMainland" } | { kind: "explore"; area?: string } | null;

/**
 * 旅行当日だけ出す「今日」のパネル：天気・今／次の予定（保存した旅行計画から）・周辺検索・ホテルへの経路。
 * 予定の完了・時刻変更・後続の調整・編集もここからできる（クイック編集）。
 */
export function LivePanel({
  day,
  weather,
  nowMin,
  onTool,
}: {
  day: TripDay;
  weather: DayWeather;
  nowPeriod: PeriodId | null;
  /** 日本時間の0時からの分 */
  nowMin: number | null;
  onTool: (t: Tool) => void;
}) {
  const { t, tx, lang } = useApp();
  const p = usePlannerText();
  const { priv, days } = useTrip();
  const reduce = useReducedMotion();
  const online = useOnline();
  const live = nowMin !== null ? liveState(day, nowMin) : null;
  // 長くならないよう2件まで（残りは件数だけ）
  const titles = (list: LiveEntry[]) => {
    const names = list.slice(0, 2).map((e) => tx(e.item.title)).join(" · ");
    return list.length > 2 ? `${names}\u00a0${t.live.more(list.length - 2).replace(" ", "\u00a0")}` : names;
  };
  const primary = live?.now[0] ?? live?.around[0] ?? null;
  // 最終日はチェックアウト後なので、ホテルではなく広島駅への経路。復路の新幹線の発車後は出さない
  const lastDay = day.index === days.length - 1;
  const station = getPlace("station");
  const backDep = priv?.trains.back.dep;
  const departed = lastDay && nowMin !== null && !!backDep && nowMin >= hmToMin(backDep);
  const hq = hotelQuery(priv);
  const dest = lastDay && station ? { query: station.mapQuery, label: t.live.station, Icon: IconTram } : hq ? { query: hq, label: t.live.hotel, Icon: IconHome } : null;

  const item = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { delay: 0.08 * i, duration: 0.4, ease: [0.2, 0.8, 0.2, 1] as const },
        };

  return (
    <section className="mx-4 mt-3 overflow-hidden rounded-[22px] bg-night text-white sm:mx-0" data-testid="live-panel" aria-label={t.live.badge}>
      {/* 日替わりのひとこと（1〜2行。実用情報を押し下げすぎないよう小さく） */}
      {DAILY_MESSAGES[day.date] && (
        <motion.p {...item(0)} className="flex items-start gap-1.5 px-4 pt-3 text-[12.5px] leading-snug text-rose-dark-bg" data-testid="daily-message">
          {/* 文中に ♡ があるときは先頭の ♡ を出さない（♡ が二重にならないように） */}
          {!DAILY_MESSAGES[day.date].ko.includes("♡") && (
            <span className="heart-beat flex-none" aria-hidden>
              ♡
            </span>
          )}
          {tx(DAILY_MESSAGES[day.date])}
        </motion.p>
      )}
      <motion.div {...item(0)} className={`px-4 ${DAILY_MESSAGES[day.date] ? "pt-2.5" : "pt-4"}`}>
        <WeatherRow w={weather} tone="dark" />
      </motion.div>

      <motion.dl {...item(1)} className="mt-3 border-t border-white/10 px-4 py-3 text-[13px]" data-testid="live-now">
        {live && (
          <div className="flex gap-3">
            <dt className="w-[4.75rem] flex-none font-semibold text-vermilion-dark-bg">{t.live.nowLabel}</dt>
            <dd className="min-w-0" data-testid="live-now-items">
              {live.now.length > 0 && (
                <span className="block">
                  <span className="font-latin text-white/60">{live.now[0].item.start}</span> · {titles(live.now)}
                </span>
              )}
              {live.around.length > 0 && (
                <span className="block">
                  <span className="text-white/60">
                    {t.periods[live.around[0].period]}
                    {live.now.length > 0 && p.liveAround}
                  </span>{" "}
                  · {titles(live.around)}
                </span>
              )}
              {live.free && <span className="text-white/80" data-testid="live-free">{p.liveFree}</span>}
              {live.overlap && (
                <span className="mt-0.5 block text-[12px] text-[#f3d48a]" data-testid="live-overlap">
                  {p.liveOverlap(live.now.length)}
                </span>
              )}
            </dd>
          </div>
        )}
        {live?.next ? (
          <div className="mt-1.5 flex gap-3">
            <dt className="w-[4.75rem] flex-none font-semibold text-white/70">{t.live.nextLabel}</dt>
            <dd className="min-w-0 text-white/80" data-testid="live-next">
              {live.next.kind === "timed" ? (
                <>
                  <span className="font-latin text-white/50">{live.next.entry.item.start}</span> · {tx(live.next.entry.item.title)}
                </>
              ) : (
                <>
                  <span className="text-white/50">{t.periods[live.next.period]}</span> · {titles(live.next.entries)}
                </>
              )}
            </dd>
          </div>
        ) : (
          live && <p className="mt-1.5 text-white/70" data-testid="live-done">{p.liveDoneToday}</p>
        )}
        {/* クイック操作：今の予定の完了・時刻変更・後続の調整・編集 */}
        {primary && (
          <div className="mt-2.5 flex flex-wrap gap-1.5" data-testid="live-actions">
            <LiveBtn
              testid="live-complete"
              onClick={() => quickApply((b) => setState(b, primary.item.id, "completed"), lang, `${tx(primary.item.title)} · ${p.completedMsg}`)}
            >
              ✓ {p.liveComplete}
            </LiveBtn>
            <LiveBtn testid="live-time" onClick={() => openEditor({ kind: "quick", itemId: primary.item.id })}>
              {p.liveTime}
            </LiveBtn>
            <LiveBtn testid="live-shift" onClick={() => openEditor({ kind: "shift", itemId: primary.item.id })}>
              {p.liveShift}
            </LiveBtn>
            <LiveBtn testid="live-edit" onClick={() => openEditor({ kind: "planner", date: day.date, itemId: primary.item.id })}>
              {p.liveEdit}
            </LiveBtn>
          </div>
        )}
        {live && live.overdue.length > 0 && (
          <button
            type="button"
            onClick={() => openEditor({ kind: "planner", date: day.date })}
            className="press hit mt-2 block text-left text-[12px] text-white/70 underline decoration-white/30 underline-offset-2"
            data-testid="live-overdue"
          >
            {p.liveOverdue(live.overdue.length)} ›
          </button>
        )}
        <p className="mt-2 text-[12px] text-white/60" data-testid="live-basis">
          {t.live.basis}
        </p>
      </motion.dl>

      <motion.div {...item(2)} className={`grid gap-2 border-t border-white/10 p-3 ${departed || !dest ? "grid-cols-1" : "grid-cols-2"}`}>
        <button
          type="button"
          onClick={() => onTool({ kind: "explore" })}
          className="press flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white text-[13.5px] font-semibold text-ink-1"
          data-testid="live-explore"
        >
          <IconSearch className="h-[18px] w-[18px]" />
          {t.live.explore}
        </button>
        {!departed && dest && (
          <a
            href={directionsUrl(dest.query)}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!online}
            onClick={(e) => !online && e.preventDefault()}
            className={`press flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white/10 text-[13.5px] font-semibold ${online ? "" : "opacity-40"}`}
            data-testid={lastDay ? "live-station" : "live-hotel"}
          >
            <dest.Icon className="h-[18px] w-[18px]" />
            {dest.label}
          </a>
        )}
      </motion.div>
    </section>
  );
}

function LiveBtn({ children, onClick, testid }: { children: React.ReactNode; onClick: () => void; testid: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="press hit min-h-9 rounded-full bg-white/10 px-3 text-[12.5px] font-semibold text-white [--hit:-5px_-2px]"
      data-testid={testid}
    >
      {children}
    </button>
  );
}

/** 宮島の日：潮位とフェリーの入口（旅行前から使える） */
export function MiyajimaTiles({ nowMin, isFerryDay, onTool }: { nowMin: number | null; isFerryDay: boolean; onTool: (t: Tool) => void }) {
  const { t, tx } = useApp();
  const live = isFerryDay && nowMin !== null;
  const level = live ? Math.round(tideAt(nowMin)) : null;
  const rising = live ? tideAt(Math.min(1440, nowMin + 5)) > tideAt(nowMin) : false;
  const events = TIDE_DAYS[TIDE_DATE].events;
  // 当日は次の満潮・干潮、それ以外は観光する日中（6〜19時）のもの
  const pick = (kind: "high" | "low") =>
    events.find((e) => e.kind === kind && (live ? e.min > nowMin! : e.min >= 360 && e.min <= 1140));
  const nextHigh = pick("high");
  const nextLow = pick("low");

  const jr = FERRY_OPERATORS[0];
  const st = ferryStatus(jr, "toIsland", FERRY_DATE, live ? nowMin : undefined);

  return (
    <div className="mt-3 grid grid-cols-2 gap-2 px-4 sm:px-0" data-testid="miyajima-tiles">
      <button
        type="button"
        onClick={() => onTool({ kind: "tide" })}
        className="press flex flex-col rounded-[20px] border border-hair bg-surface p-3 text-left"
        data-testid="open-tide"
      >
        <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink-2">
          <IconTide className="h-4 w-4 text-sea-2" />
          {t.tide.title}
          <span className="font-latin ml-auto text-ink-3">12.29</span>
        </span>
        <TideSpark minute={live ? nowMin : null} className="mt-2 h-9 w-full text-sea-2" />
        <span className="mt-1.5 text-[12px] leading-snug text-ink-2">
          {live ? (
            <>
              <b className="font-latin text-[15px] font-semibold text-ink-1">{level}cm</b> {rising ? "↑" : "↓"}
            </>
          ) : (
            <>
              {nextHigh && (
                <>
                  {t.tide.high} <b className="font-latin font-semibold text-ink-1">{minToHm(nextHigh.min)}</b>
                </>
              )}
              {nextLow && (
                <>
                  {" "}
                  · {t.tide.low} <b className="font-latin font-semibold text-ink-1">{minToHm(nextLow.min)}</b>
                </>
              )}
            </>
          )}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onTool({ kind: "ferry" })}
        className="press flex flex-col rounded-[20px] border border-hair bg-surface p-3 text-left"
        data-testid="open-ferry"
      >
        <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink-2">
          <IconFerry className="h-4 w-4 text-sea-2" />
          {t.ferry.title}
          <IconArrow className="ml-auto h-3.5 w-3.5 text-ink-3" />
        </span>
        <span className="mt-2 text-[12px] text-ink-3">{t.ferry.toIsland}</span>
        {st.kind === "ok" && live && !st.ended ? (
          <span className="mt-0.5 flex items-baseline gap-2">
            <b className="font-latin text-[22px] font-semibold leading-none tracking-[-0.03em]">{st.next[0]}</b>
            <span className="text-[12px] font-semibold text-vermilion">{t.ferry.in(ferryMinutes(st.next[0]) - nowMin!)}</span>
          </span>
        ) : st.kind === "ok" && live && st.ended ? (
          <span className="mt-0.5 text-[12.5px] font-semibold">{t.ferry.ended(st.last)}</span>
        ) : st.kind === "ok" ? (
          <span className="mt-0.5 text-[12px] leading-snug text-ink-2">
            {tx(jr.short)} {tx(st.table.name)}
            <br />
            <b className="font-latin text-[15px] font-semibold text-ink-1">
              {st.first} – {st.last}
            </b>
          </span>
        ) : null}
      </button>
    </div>
  );
}
