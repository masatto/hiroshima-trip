"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { getSpot } from "@/data/spots";
import { GUIDE_SIGHTS, GUIDE_TASTES, OPTIONAL } from "@/data/trip";
import { scheduleRefs } from "@/lib/plan/select";
import { useTrip } from "@/lib/plan/store";
import type { L10n } from "@/data/types";
import { useApp } from "@/i18n/app";
import { useAnswers } from "@/lib/answers";
import Photo from "./Photo";
import type { SheetTarget } from "./Sheet";

type Cat = "see" | "eat" | "extra";

/** 英字の小見出し（装飾。意味は上のタブの日本語・韓国語と同じ） */
const GUIDE_HEADINGS: Record<Cat, string> = {
  see: "Places to see, together.",
  eat: "Things to taste, together.",
  extra: "If we have time.",
};

/**
 * 観光・グルメ。日程に入っている場所は「n日目」の印だけ出し、説明は詳細シートに集約する。
 * ヒアリングで「興味なし」にした場所はここに出さない。
 */
export default function GuideView({ onOpen }: { onOpen: (t: SheetTarget) => void }) {
  const { t } = useApp();
  const reduce = useReducedMotion();
  const { answers, loaded } = useAnswers();
  const [cat, setCat] = useState<Cat>("see");

  const notInterested = (id: string) => loaded && answers.ratings[id] === "no";
  const source: { id: string; note?: L10n }[] =
    cat === "see" ? GUIDE_SIGHTS.map((id) => ({ id })) : cat === "eat" ? GUIDE_TASTES.map((id) => ({ id })) : OPTIONAL.map((o) => ({ id: o.spotId, note: o.note }));
  const list = source.filter((x) => getSpot(x.id) && !notInterested(x.id));
  const hidden = source.length - list.length;
  const [lead, ...rest] = list;

  return (
    <div className="px-4 pt-3 sm:px-0">
      <div role="tablist" aria-label={t.tabs.guide} className="flex gap-1 rounded-full bg-ink-1/[0.06] p-0.5">
        {(["see", "eat", "extra"] as const).map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={cat === c}
            onClick={() => setCat(c)}
            className={`press hit relative min-h-9 flex-1 rounded-full [--hit:-4px_0] text-[13px] font-medium ${cat === c ? "text-ink-1" : "text-ink-2"}`}
            data-testid={`guide-${c}`}
          >
            {cat === c && (
              <motion.span
                layoutId={reduce ? undefined : "guide-pill"}
                className="absolute inset-0 rounded-full bg-surface shadow-[0_1px_2px_rgba(0,0,0,.08)]"
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            )}
            <span className="relative">{t.guide[c]}</span>
          </button>
        ))}
      </div>
      <p className="f-serif mt-4 text-[22px] italic leading-tight text-ink-1" data-testid="guide-heading">
        {GUIDE_HEADINGS[cat]}
      </p>
      {cat === "eat" && <p className="mt-1 text-[12px] text-ink-2">{t.guide.eatNote}</p>}

      <motion.div
        key={cat}
        initial={reduce ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        data-testid="guide-list"
      >
        {lead && <Lead id={lead.id} note={lead.note} onOpen={onOpen} />}
        <ul className="mt-2">
          {rest.map((x) => (
            <Row key={x.id} id={x.id} note={x.note} onOpen={onOpen} />
          ))}
        </ul>
        {hidden > 0 && (
          <p className="mt-3 text-[12px] text-ink-3" data-testid="guide-hidden">
            {t.guide.hidden(hidden)}
          </p>
        )}
      </motion.div>
    </div>
  );
}

function Meta({ id }: { id: string }) {
  const { t } = useApp();
  const spot = getSpot(id)!;
  const { days } = useTrip();
  const refs = scheduleRefs(days, id);
  if (!refs.length && !spot.winter.needsCheck) return null;
  return (
    <span className="mt-1.5 flex flex-wrap gap-1">
      {refs.map((r) => (
        <span key={r.day} className="font-latin rounded-full bg-ink-1 px-1.5 py-px text-[12px] font-semibold text-white" data-testid="in-schedule">
          {t.dayShort(r.day)}
        </span>
      ))}
      {spot.winter.needsCheck && (
        <span className="rounded-full bg-[#f3e6c9] px-1.5 py-px text-[12px] font-semibold text-[#6d5016]">{t.guide.yearEnd}</span>
      )}
    </span>
  );
}

function Lead({ id, note, onOpen }: { id: string; note?: L10n; onOpen: (t: SheetTarget) => void }) {
  const { tx } = useApp();
  const spot = getSpot(id)!;
  return (
    <button type="button" onClick={() => onOpen({ spotId: id })} className="press mt-4 block w-full text-left" aria-haspopup="dialog">
      <span className="relative block overflow-hidden rounded-[22px]">
        <Photo spotId={id} decorative sizes="(min-width: 1024px) 560px, 100vw" className="aspect-[4/3] w-full" />
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_50%,rgba(0,0,0,.55))]" />
        <span className="absolute inset-x-0 bottom-0 p-4 text-white">
          <span className="block text-[12px] text-white/75">{tx(spot.area)}</span>
          <span className="mt-0.5 block text-[21px] font-semibold tracking-[-0.01em]">{tx(spot.name)}</span>
        </span>
      </span>
      <span className="mt-2.5 block text-[13px] leading-relaxed text-ink-2">{note ? tx(note) : tx(spot.highlight)}</span>
      <Meta id={id} />
    </button>
  );
}

function Row({ id, note, onOpen }: { id: string; note?: L10n; onOpen: (t: SheetTarget) => void }) {
  const { tx } = useApp();
  const spot = getSpot(id)!;
  return (
    <li className="border-b border-hair last:border-b-0">
      <button type="button" onClick={() => onOpen({ spotId: id })} className="press flex w-full gap-3.5 py-3.5 text-left" aria-haspopup="dialog">
        <Photo spotId={id} decorative sizes="88px" className="h-[76px] w-[76px] flex-none rounded-[14px]" />
        <span className="min-w-0 flex-1">
          <span className="block text-[15.5px] font-semibold leading-snug tracking-[-0.01em]">{tx(spot.name)}</span>
          <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-relaxed text-ink-2">{note ? tx(note) : tx(spot.highlight)}</span>
          <Meta id={id} />
        </span>
      </button>
    </li>
  );
}
