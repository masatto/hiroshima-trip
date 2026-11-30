"use client";

import { GROUPS } from "@/data/groups";
import type { GroupId } from "@/data/types";
import { useI18n } from "@/i18n/I18nProvider";

export type StatusFilter = "all" | "unanswered" | "answered";

type Props = {
  group: GroupId | "all";
  status: StatusFilter;
  onGroup: (g: GroupId | "all") => void;
  onStatus: (s: StatusFilter) => void;
  count: number;
};

const chip = (active: boolean) =>
  `min-h-10 rounded-full border px-4 text-[13px] font-medium transition-colors ${
    active ? "border-wine bg-wine text-white" : "border-sand bg-white text-ink"
  }`;

export default function FilterBar({ group, status, onGroup, onStatus, count }: Props) {
  const { t, tx } = useI18n();
  const statuses: { id: StatusFilter; label: string }[] = [
    { id: "all", label: t.filter.statusAll },
    { id: "unanswered", label: t.filter.unanswered },
    { id: "answered", label: t.filter.answered },
  ];
  return (
    <section className="space-y-3" aria-label={t.filter.category}>
      <div>
        <h2 className="mb-2 text-[12px] font-bold tracking-wider text-muted">{t.filter.category}</h2>
        <div className="flex flex-wrap gap-2" data-testid="group-filter">
          <button type="button" className={chip(group === "all")} aria-pressed={group === "all"} onClick={() => onGroup("all")}>
            {t.filter.all}
          </button>
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              data-group={g.id}
              className={chip(group === g.id)}
              aria-pressed={group === g.id}
              onClick={() => onGroup(g.id)}
            >
              {g.emoji} {tx(g.label)}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h2 className="mb-2 text-[12px] font-bold tracking-wider text-muted">{t.filter.status}</h2>
        <div className="flex items-center justify-between gap-2">
          <div className="grid flex-1 grid-cols-3 rounded-full border border-sand bg-cream p-1" data-testid="status-filter">
            {statuses.map((s) => (
              <button
                key={s.id}
                type="button"
                data-status={s.id}
                aria-pressed={status === s.id}
                onClick={() => onStatus(s.id)}
                className={`min-h-9 rounded-full px-1 text-[12.5px] font-medium leading-tight ${
                  status === s.id ? "bg-white text-wine shadow-sm" : "text-muted"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <span className="shrink-0 text-[13px] text-muted" data-testid="result-count">
            {t.filter.resultCount(count)}
          </span>
        </div>
      </div>
    </section>
  );
}
