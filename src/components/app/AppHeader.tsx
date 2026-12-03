"use client";

import type { Lang } from "@/data/types";
import { useApp } from "@/i18n/app";
import { toJst, type TripPhase } from "@/lib/time";

/** 上部バー：タイトル・日程・出発までの日数・言語切り替え */
export default function AppHeader({
  phase,
  preview,
  onLang,
}: {
  phase: TripPhase | null;
  preview: Date | null;
  onLang: (l: Lang) => void;
}) {
  const { t, lang } = useApp();

  let badge: { big: string; small: string } | null = null;
  if (phase?.kind === "before")
    badge = { big: `D-${phase.daysLeft}`, small: phase.daysLeft === 1 ? t.phase.tomorrow : t.phase.before };
  else if (phase?.kind === "during") badge = { big: `DAY ${phase.dayIndex + 1}`, small: t.today };
  else if (phase?.kind === "after") badge = { big: "—", small: t.phase.after };

  return (
    <header className="bar sticky top-0 z-30 border-b border-hair/70 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4 sm:px-6">
        <div className="min-w-0 flex-1">
          <h1 className="font-latin text-[17px] font-semibold leading-none tracking-[-0.01em]">{t.title}</h1>
          <p className="mt-1 truncate text-[11.5px] leading-none text-ink-2">
            <span className="font-latin">{t.dates}</span> · {t.nights}
          </p>
        </div>
        {badge && (
          <div className="text-right" data-testid="countdown" title={badge.small}>
            <p className="font-latin text-[15px] font-semibold leading-none tracking-[-0.01em]">{badge.big}</p>
            <p className="mt-1 text-[10.5px] leading-none text-ink-3">{badge.small}</p>
          </div>
        )}
        <div
          role="group"
          aria-label={t.lang}
          className="flex rounded-full bg-ink-1/[0.06] p-0.5 text-[11px] font-semibold"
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
              className={`press font-latin min-h-8 min-w-9 rounded-full px-2 tracking-[0.06em] ${
                lang === code ? "bg-surface text-ink-1 shadow-[0_1px_2px_rgba(0,0,0,.08)]" : "text-ink-3"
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
    <div className="flex items-center justify-center gap-2 bg-[#f3e6c9] py-1 text-[11px] text-[#6d5016]" data-testid="preview-badge">
      <span className="font-latin font-semibold tracking-[0.12em]">{t.preview.label}</span>
      <span className="font-latin">
        {date} {String(hour).padStart(2, "0")}:{String(minute).padStart(2, "0")} JST
      </span>
      <button type="button" onClick={exit} className="underline underline-offset-2">
        {t.preview.exit}
      </button>
    </div>
  );
}
