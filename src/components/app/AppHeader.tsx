"use client";

import type { Lang } from "@/data/types";
import { useApp } from "@/i18n/app";
import { toJst, type TripPhase } from "@/lib/time";

/** 上部バー：タイトル・日程・出発までの日数・言語切り替え */
export default function AppHeader({
  phase,
  preview,
  onLang,
  overlay = false,
}: {
  phase: TripPhase | null;
  preview: Date | null;
  onLang: (l: Lang) => void;
  /** Home のタイトルの上に重ねる（タイトル・日数は Home に大きく出すので省略） */
  overlay?: boolean;
}) {
  const { t, lang } = useApp();
  // 旅行当日はバーが暗くなり「LIVE」表示に切り替わる
  const isLive = phase?.kind === "during";
  const live = isLive && !overlay; // 暗い背景（文字は白）

  let badge: { big: string; small: string } | null = null;
  if (phase?.kind === "before")
    badge = {
      big: `D-${phase.daysLeft}`,
      small: phase.daysLeft === 1 ? t.phase.tomorrow : t.phase.before,
    };
  else if (phase?.kind === "during")
    badge = { big: `DAY ${phase.dayIndex + 1}`, small: t.live.badge };
  else if (phase?.kind === "after") badge = { big: t.phase.after, small: "" };

  return (
    <header
      className={`top-0 z-30 border-b pt-[env(safe-area-inset-top)] transition-colors duration-500 ${
        overlay
          ? "absolute inset-x-0 border-b-0 text-ink-1"
          : isLive
            ? "sticky border-white/10 bg-night text-white"
            : "bar sticky border-hair/70"
      }`}
      data-live={isLive || undefined}
      data-overlay={overlay || undefined}
    >
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4 sm:px-6">
        <div className={`min-w-0 flex-1 ${overlay ? "invisible" : ""}`} aria-hidden={overlay || undefined}>
          <h1 className="f-serif text-[21px] font-semibold italic leading-none">
            {t.title}
          </h1>
          <p
            className={`mt-1 truncate text-[11.5px] leading-none ${live ? "text-white/60" : "text-ink-2"}`}
          >
            <span className="font-latin">{t.dates}</span> · {t.nights}
          </p>
        </div>
        {badge && !overlay && (
          <div
            className="text-right"
            data-testid="countdown"
            title={badge.small}
          >
            <p className="font-latin text-[15px] font-semibold leading-none tracking-[-0.01em]">
              {badge.big}
            </p>
            {badge.small && (
              <p
                className={`mt-1 flex items-center justify-end gap-1 text-[10.5px] leading-none ${live ? "font-semibold tracking-[0.12em] text-vermilion-dark-bg" : "text-ink-3"}`}
              >
                {live && (
                  <span className="live-dot h-1.5 w-1.5 rounded-full bg-vermilion-dark-bg" />
                )}
                {badge.small}
              </p>
            )}
          </div>
        )}
        <div
          role="group"
          aria-label={t.lang}
          className={`flex rounded-full p-0.5 text-[11px] font-semibold ${overlay ? "bg-white/75 shadow-[0_1px_3px_rgba(59,43,48,.08)] backdrop-blur" : live ? "bg-white/10" : "bg-ink-1/[0.06]"}`}
          data-testid="lang-toggle"
        >
          {(
            [
              ["ko", "KO", "한국어"],
              ["ja", "JA", "日本語"],
            ] as const
          ).map(([code, short, full]) => (
            <button
              key={code}
              type="button"
              lang={code}
              aria-label={full}
              aria-pressed={lang === code}
              onClick={() => onLang(code)}
              className={`press hit font-latin min-h-8 min-w-10 rounded-full [--hit:-6px_-2px] px-2 tracking-[0.06em] ${
                lang === code
                  ? "bg-surface text-ink-1 shadow-[0_1px_2px_rgba(0,0,0,.08)]"
                  : live
                    ? "text-white/50"
                    : "text-ink-3"
              }`}
            >
              {short}
            </button>
          ))}
        </div>
      </div>
      {preview && <PreviewStrip now={preview} />}
    </header>
  );
}

function PreviewStrip({ now }: { now: Date }) {
  const { t } = useApp();
  const { date, hour, minute } = toJst(now);
  const exit = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("now");
    window.location.href = url.toString();
  };
  return (
    <div
      className="flex items-center justify-center gap-2 bg-[#f3e6c9] py-1 text-[11px] text-[#6d5016]"
      data-testid="preview-badge"
    >
      <span className="font-latin font-semibold tracking-[0.12em]">
        {t.preview.label}
      </span>
      <span className="font-latin">
        {date} {String(hour).padStart(2, "0")}:{String(minute).padStart(2, "0")}{" "}
        JST
      </span>
      <button
        type="button"
        onClick={exit}
        className="underline underline-offset-2"
      >
        {t.preview.exit}
      </button>
    </div>
  );
}
