"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import FilterBar, { type StatusFilter } from "@/components/FilterBar";
import SpotCard from "@/components/SpotCard";
import SpotImage from "@/components/SpotImage";
import { getSpot, SPOTS } from "@/data/spots";
import type { GroupId } from "@/data/types";
import { useI18n } from "@/i18n/I18nProvider";
import { useAnswers } from "@/lib/answers";

export default function HomePage() {
  const { t } = useI18n();
  const { answers } = useAnswers();
  const [group, setGroup] = useState<GroupId | "all">("all");
  const [status, setStatus] = useState<StatusFilter>("all");

  const list = useMemo(
    () =>
      SPOTS.filter((s) => group === "all" || s.group === group).filter((s) => {
        const r = answers.ratings[s.id];
        return status === "all" || (status === "answered" ? !!r : !r);
      }),
    [group, status, answers.ratings],
  );

  const allDone = SPOTS.every((s) => answers.ratings[s.id]);
  const hero = getSpot("itsukushima")!;

  return (
    <div className="space-y-8 px-4 pt-5">
      <section className="overflow-hidden rounded-[32px] bg-white shadow-[0_10px_40px_-20px_rgba(59,47,42,0.35)]">
        <div className="relative">
          <SpotImage spot={hero} priority />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="text-[12px] tracking-widest opacity-90">{t.hero.eyebrow}</p>
            <h1 className="font-display mt-1 text-[30px] leading-tight drop-shadow">{t.hero.title}</h1>
          </div>
        </div>
        <div className="space-y-4 p-5">
          <p className="text-[15px] leading-relaxed">{t.hero.lead}</p>
          <ul className="flex flex-wrap gap-2">
            {t.hero.facts.map((f) => (
              <li key={f} className="rounded-full bg-cream px-3 py-1.5 text-[13px]">
                {f}
              </li>
            ))}
          </ul>
          <p className="rounded-2xl bg-wine-soft/60 px-4 py-3 text-[13px] leading-relaxed text-ink">{t.hero.howto}</p>
        </div>
      </section>

      {allDone && (
        <Link
          href="/hearing/result/"
          className="block rounded-2xl bg-wine px-5 py-4 text-center text-[15px] font-bold text-white"
        >
          🎉 {t.progress.complete} →
        </Link>
      )}

      <FilterBar group={group} status={status} onGroup={setGroup} onStatus={setStatus} count={list.length} />

      <div className="space-y-6" data-testid="spot-list">
        {list.map((s, i) => (
          <SpotCard key={s.id} spot={s} priority={i < 2} />
        ))}
        {list.length === 0 && (
          <p className="rounded-2xl bg-cream px-5 py-10 text-center text-[14px] text-muted">{t.filter.empty}</p>
        )}
      </div>

      <footer className="space-y-2 pb-4 text-center text-[11px] leading-relaxed text-muted">
        <p>{t.footer.note}</p>
        <p>{t.footer.credit}</p>
      </footer>
    </div>
  );
}
