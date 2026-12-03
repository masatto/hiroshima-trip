"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { FERRY_DATE, FERRY_OPERATORS, ferryMinutes, ferryStatus, isOtoriiRun, type FerryDir, type FerryOperator } from "@/data/ferry";
import { useApp } from "@/i18n/app";
import { IconExternal, IconFerry } from "./Icons";

/** 宮島口 ⇄ 宮島 のフェリー。当日（12/29）は次の便までの時間を出す */
export default function FerryView({ nowMin, initialDir = "toIsland" }: { nowMin: number | null; initialDir?: FerryDir }) {
  const { t } = useApp();
  const [dir, setDir] = useState<FerryDir>(initialDir);

  return (
    <div data-testid="ferry-view">
      <div role="tablist" aria-label={t.ferry.title} className="relative grid grid-cols-2 rounded-full bg-ink-1/[0.06] p-1 text-[13px] font-semibold">
        {(["toIsland", "toMainland"] as const).map((d) => (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={dir === d}
            onClick={() => setDir(d)}
            className={`press relative z-10 min-h-10 rounded-full px-2 ${dir === d ? "text-ink-1" : "text-ink-3"}`}
            data-testid={`ferry-dir-${d}`}
          >
            {dir === d && (
              <motion.span
                layoutId="ferry-dir"
                className="absolute inset-0 -z-10 rounded-full bg-surface shadow-[0_1px_3px_rgba(0,0,0,.1)]"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            )}
            {d === "toIsland" ? t.ferry.toIsland : t.ferry.toMainland}
          </button>
        ))}
      </div>

      {nowMin === null && <p className="mt-3 text-[12px] text-ink-3">{t.ferry.dayLabel} · {t.ferry.notToday}</p>}

      <div className="mt-3 space-y-3">
        {FERRY_OPERATORS.map((op) => (
          <OperatorCard key={op.id} op={op} dir={dir} nowMin={nowMin} />
        ))}
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-ink-3" data-testid="ferry-disclaimer">
        {t.ferry.disclaimer} {t.ferry.retrieved(FERRY_OPERATORS[0].source.retrieved)}
      </p>
    </div>
  );
}

function OperatorCard({ op, dir, nowMin }: { op: FerryOperator; dir: FerryDir; nowMin: number | null }) {
  const { t, tx } = useApp();
  const [open, setOpen] = useState(false);
  const st = ferryStatus(op, dir, FERRY_DATE, nowMin ?? undefined);

  return (
    <section className="rounded-[20px] border border-hair bg-surface p-4" data-testid={`ferry-${op.id}`} data-status={st.kind}>
      <header className="flex items-start gap-2">
        <IconFerry className="mt-0.5 h-4 w-4 flex-none text-sea-2" />
        <div className="min-w-0 flex-1">
          <h3 className="text-[14px] font-semibold leading-snug">{tx(op.name)}</h3>
          <p className="mt-0.5 text-[11.5px] text-ink-3">
            {st.kind === "ok" ? tx(st.table.name) : t.ferry.reference}
            {op.crossing && <> · {t.ferry.crossing(tx(op.crossing))}</>}
          </p>
        </div>
      </header>

      {st.kind === "unconfirmed" ? (
        <p className="mt-3 rounded-2xl bg-[#f3e6c9]/70 px-3 py-2.5 text-[12.5px] leading-relaxed text-[#6d5016]" data-testid="ferry-unconfirmed">
          {t.ferry.unconfirmed}
        </p>
      ) : nowMin !== null ? (
        st.ended ? (
          <p className="mt-3 text-[15px] font-semibold" data-testid="ferry-ended">
            {t.ferry.ended(st.last)}
          </p>
        ) : (
          <div className="mt-3" data-testid="ferry-next">
            <p className="text-[11.5px] text-ink-3">{nowMin < ferryMinutes(st.first) ? t.ferry.first(st.first) : t.ferry.next}</p>
            <div className="mt-0.5 flex items-baseline gap-3">
              <span className="font-latin text-[38px] font-semibold leading-none tracking-[-0.04em]" data-testid="ferry-next-time">
                {st.next[0]}
              </span>
              <span className="text-[15px] font-semibold text-vermilion" data-testid="ferry-countdown">
                {t.ferry.in(ferryMinutes(st.next[0]) - nowMin)}
              </span>
              {isOtoriiRun(op, dir, st.next[0]) && <OtoriiTag />}
            </div>
            {st.next.length > 1 && (
              <p className="mt-2 text-[12.5px] text-ink-2" data-testid="ferry-then">
                {t.ferry.then}{" "}
                {st.next.slice(1, 4).map((x, i) => (
                  <span key={x} className="font-latin font-semibold text-ink-1">
                    {i > 0 && " · "}
                    {x}
                  </span>
                ))}
              </p>
            )}
          </div>
        )
      ) : (
        <p className="mt-3 text-[12.5px] text-ink-2">
          {t.ferry.first(st.first)} · <span className="font-latin">{st.last}</span>
        </p>
      )}

      {st.kind === "ok" && op.otorii && dir === "toIsland" && (
        <p className="mt-2 text-[11.5px] leading-relaxed text-ink-3">{tx(op.otorii.note)}</p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {st.kind === "ok" && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="press hit min-h-9 rounded-full bg-ink-1/[0.06] [--hit:-4px_0] px-3 text-[12px] font-semibold"
            data-testid={`ferry-table-toggle-${op.id}`}
          >
            {t.ferry.all} {open ? "−" : "+"}
          </button>
        )}
        <a
          href={op.timetableUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="press hit flex min-h-9 items-center gap-1 rounded-full border border-hair px-3 [--hit:-4px_0] text-[12px] font-semibold"
        >
          {t.ferry.official}
          <IconExternal className="h-3 w-3" />
        </a>
        <a
          href={op.infoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="press hit flex min-h-9 items-center gap-1 rounded-full border border-hair px-3 [--hit:-4px_0] text-[12px] font-semibold"
        >
          {t.ferry.info}
          <IconExternal className="h-3 w-3" />
        </a>
      </div>

      {open && st.kind === "ok" && <Timetable times={st.times} nowMin={nowMin} op={op} dir={dir} />}
    </section>
  );
}

function OtoriiTag() {
  const { t } = useApp();
  return <span className="rounded-full bg-vermilion/10 px-2 py-0.5 text-[11px] font-semibold text-vermilion">{t.ferry.otorii}</span>;
}

/** 時刻表（時ごと）。当日は過ぎた便を薄く */
function Timetable({ times, nowMin, op, dir }: { times: string[]; nowMin: number | null; op: FerryOperator; dir: FerryDir }) {
  const byHour = new Map<string, string[]>();
  for (const x of times) byHour.set(x.slice(0, 2), [...(byHour.get(x.slice(0, 2)) ?? []), x]);
  return (
    <table className="font-latin mt-3 w-full text-[13px]" data-testid={`ferry-table-${op.id}`}>
      <tbody>
        {[...byHour].map(([h, list]) => (
          <tr key={h} className="border-t border-hair">
            <th scope="row" className="w-9 py-1.5 text-left align-top font-semibold text-ink-3">
              {Number(h)}
            </th>
            <td className="py-1.5">
              <span className="flex flex-wrap gap-x-3 gap-y-0.5">
                {list.map((x) => {
                  const past = nowMin !== null && ferryMinutes(x) < nowMin;
                  return (
                    <span key={x} className={`${past ? "text-ink-3/60 line-through decoration-ink-3/40" : ""} ${isOtoriiRun(op, dir, x) ? "text-vermilion" : ""}`}>
                      {x.slice(3)}
                    </span>
                  );
                })}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
