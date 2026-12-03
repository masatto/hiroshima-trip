"use client";

import Link from "next/link";
import { QUESTIONS } from "@/data/questions";
import { SPOTS } from "@/data/spots";
import type { Lang } from "@/data/types";
import { useI18n } from "@/i18n/I18nProvider";
import { isExtraAnswered, useAnswers } from "@/lib/answers";

const LANGS: { id: Lang; label: string }[] = [
  { id: "ko", label: "한국어" },
  { id: "ja", label: "日本語" },
];

export default function Header() {
  const { lang, setLang, t } = useI18n();
  const { answers } = useAnswers();
  const done = SPOTS.filter((s) => answers.ratings[s.id]).length;
  const total = SPOTS.length;
  const qDone = QUESTIONS.filter((q) => isExtraAnswered(answers.extra[q.id])).length;
  const pct = Math.round((done / total) * 100);

  return (
    <header className="sticky top-0 z-30 border-b border-beige/80 bg-ivory/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-2.5">
        <div className="min-w-0">
          <Link href="/" className="block truncate text-[11px] tracking-[0.18em] text-muted" data-testid="back-to-story">
            ← HIROSHIMA — OUR STORY
          </Link>
          <Link href="/hearing/" className="font-display block text-[15px] leading-tight text-wine min-[400px]:text-[17px]">
            {t.siteTitle}
          </Link>
        </div>
        <div
          role="group"
          aria-label={t.langLabel}
          className="flex shrink-0 rounded-full border border-sand bg-cream p-0.5 text-[13px]"
        >
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              lang={l.id}
              aria-pressed={lang === l.id}
              onClick={() => setLang(l.id)}
              className={`min-h-9 rounded-full px-2.5 font-medium min-[400px]:px-3 transition-colors ${
                lang === l.id ? "bg-wine text-white shadow-sm" : "text-muted"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-2xl px-4 pb-2.5" data-testid="progress">
        <div className="mb-1 flex items-baseline justify-between text-[12px] text-muted">
          <span>
            {t.progress.label}・<span data-testid="progress-count">{t.progress.count(done, total)}</span>
          </span>
          <span>
            {t.nav.questions} {qDone}/{QUESTIONS.length}
          </span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-beige"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
        >
          <div className="h-full rounded-full bg-wine transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </header>
  );
}
