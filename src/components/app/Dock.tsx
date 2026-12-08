"use client";

import { motion, useReducedMotion } from "motion/react";
import { DAY_META as DAYS } from "@/lib/plan/select";
import { useApp } from "@/i18n/app";
import { IconGuide, IconHomeTab, IconMap, IconStay, IconTrip } from "./Icons";

export type Tab = "home" | "trip" | "map" | "guide" | "stay";
export const TABS: Tab[] = ["home", "trip", "map", "guide", "stay"];

/**
 * 画面下の固定ドック。親指で届く位置に「日付」と「タブ」をまとめる。
 * 日付の行は「日程」のときだけ出す（地図は画面上部に日付の切り替えがある）。選択中の日は日程・地図で共有する。
 */
export default function Dock({
  tab,
  day,
  todayDay,
  onTab,
  onDay,
}: {
  tab: Tab;
  day: number;
  todayDay: number | null;
  onTab: (t: Tab) => void;
  onDay: (d: number) => void;
}) {
  const { t, tx } = useApp();
  const reduce = useReducedMotion();
  const showDays = tab === "trip";
  const icons = { home: IconHomeTab, trip: IconTrip, map: IconMap, guide: IconGuide, stay: IconStay };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
      <nav
        aria-label="Main"
        className="dock pointer-events-auto mx-auto max-w-[440px] rounded-[26px] p-1.5 text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,.45)]"
        data-testid="dock"
      >
        <motion.div
          initial={false}
          animate={{ height: showDays ? "auto" : 0, opacity: showDays ? 1 : 0 }}
          transition={reduce ? { duration: 0 } : { duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          className="overflow-hidden"
          aria-hidden={!showDays}
        >
          <div role="tablist" aria-label={t.tabs.trip} className="grid grid-cols-3 gap-1 pb-1.5" data-testid="day-switcher">
            {DAYS.map((d) => {
              const n = d.index + 1;
              const on = n === day;
              return (
                <button
                  key={n}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  tabIndex={showDays ? 0 : -1}
                  onClick={() => onDay(n)}
                  className={`press relative flex h-11 items-center justify-center gap-1.5 rounded-[18px] ${
                    on ? "text-ink-1" : "text-white/80"
                  }`}
                  data-testid={`day-${n}`}
                >
                  {on && (
                    <motion.span
                      layoutId={reduce ? undefined : "day-pill"}
                      className="absolute inset-0 rounded-[18px] bg-white"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                  <span className="font-latin relative text-[17px] font-semibold tracking-[-0.02em]">{d.date.slice(8)}</span>
                  <span className="relative text-[12px] opacity-85">{tx(d.weekday)}</span>
                  {todayDay === n && (
                    <span className="relative ml-0.5 h-1.5 w-1.5 rounded-full bg-vermilion" aria-label={t.today} />
                  )}
                </button>
              );
            })}
          </div>
        </motion.div>
        <div className={`grid grid-cols-5 ${showDays ? "border-t border-white/10 pt-1" : ""}`}>
          {TABS.map((id) => {
            const Icon = icons[id];
            const on = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTab(id)}
                aria-current={on ? "page" : undefined}
                className={`press flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[18px] ${
                  on ? "text-white" : "text-white/65"
                }`}
                data-testid={`tab-${id}`}
              >
                <Icon className="h-[22px] w-[22px]" />
                <span className="max-w-full truncate px-0.5 text-[12px] font-medium">{t.tabs[id]}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
