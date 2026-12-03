"use client";

import { getSpot } from "@/data/spots";
import { GUIDE_SIGHTS, GUIDE_TASTES, OPTIONAL } from "@/data/trip";
import type { L10n } from "@/data/types";
import { useStory } from "@/i18n/story";
import { useAnswers } from "@/lib/answers";
import Photo from "./Photo";
import Reveal from "./Reveal";

/** カードの大きさを変えて、雑誌の見開きのようなリズムを作る */
const SIZES = [
  "w-[78vw] max-w-[340px] aspect-[3/4]",
  "w-[62vw] max-w-[260px] aspect-[4/5]",
  "w-[86vw] max-w-[420px] aspect-[4/3]",
  "w-[62vw] max-w-[260px] aspect-[3/4]",
];

export default function Guide({ onOpen }: { onOpen: (spotId: string) => void }) {
  const { s, tx } = useStory();
  const { answers, loaded } = useAnswers();
  const liked = (id: string) => loaded && (answers.ratings[id] === "must" || answers.ratings[id] === "want");

  return (
    <section id="guide" className="bg-paper py-24 text-night" aria-labelledby="guide-title">
      <div className="mx-auto max-w-3xl px-6 sm:px-12">
        <Reveal>
          <p className="font-latin text-[11px] tracking-[0.42em] text-fog" data-anchor>
            {s.guide.label}
          </p>
          <h2 id="guide-title" className="font-display mt-4 text-[clamp(26px,6.6vw,42px)] leading-snug">
            {s.guide.title}
          </h2>
        </Reveal>
      </div>

      <Rail
        id="guide-see"
        en={s.guide.see}
        local={s.guide.seeLocal}
        ids={GUIDE_SIGHTS}
        onOpen={onOpen}
        liked={liked}
        likedLabel={s.guide.liked}
        swipe={s.guide.swipe}
      />
      <Rail
        id="guide-taste"
        en={s.guide.taste}
        local={s.guide.tasteLocal}
        note={s.guide.tasteNote}
        ids={GUIDE_TASTES}
        onOpen={onOpen}
        liked={liked}
        likedLabel={s.guide.liked}
        swipe={s.guide.swipe}
      />

      <div className="mx-auto mt-16 max-w-3xl px-6 sm:px-12">
        <Reveal>
          <h3 className="flex items-baseline gap-3">
            <span className="font-latin text-[22px] italic">{s.guide.maybe}</span>
            <span className="text-[13px] text-graphite">{s.guide.maybeLocal}</span>
          </h3>
        </Reveal>
        <ul className="mt-5 divide-y divide-night/10 border-y border-night/10" data-testid="optional-list">
          {OPTIONAL.map((o) => {
            const spot = getSpot(o.spotId);
            if (!spot) return null;
            return (
              <li key={o.spotId}>
                <button
                  type="button"
                  onClick={() => onOpen(o.spotId)}
                  className="flex min-h-14 w-full items-center gap-4 py-3 text-left"
                  aria-haspopup="dialog"
                >
                  <Photo spotId={o.spotId} decorative sizes="56px" className="h-14 w-14 flex-none rounded-xl" />
                  <span className="flex-1">
                    <span className="font-display block text-[16.5px]">
                      {tx(spot.name)}
                      {liked(o.spotId) && <Heart label={s.guide.liked} />}
                    </span>
                    <span className="mt-0.5 block text-[12.5px] text-graphite">{tx(o.note as L10n)}</span>
                  </span>
                  <span aria-hidden className="text-night/35">
                    →
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Rail({
  id,
  en,
  local,
  note,
  ids,
  onOpen,
  liked,
  likedLabel,
  swipe,
}: {
  id: string;
  en: string;
  local: string;
  note?: string;
  ids: string[];
  onOpen: (id: string) => void;
  liked: (id: string) => boolean;
  likedLabel: string;
  swipe: string;
}) {
  const { tx } = useStory();
  return (
    <div className="mt-14" data-testid={id}>
      <div className="mx-auto flex max-w-3xl items-end justify-between gap-4 px-6 sm:px-12">
        <h3 className="flex items-baseline gap-3">
          <span className="font-latin text-[clamp(34px,9vw,54px)] font-light italic leading-none">{en}</span>
          <span className="text-[13px] text-graphite">{local}</span>
        </h3>
        <span className="font-latin pb-1 text-[11px] tracking-[0.2em] text-fog">{swipe} →</span>
      </div>
      {note && <p className="mx-auto mt-3 max-w-3xl px-6 text-[13.5px] leading-relaxed text-graphite sm:px-12">{note}</p>}
      <ul
        className="rail mt-6 gap-3 px-6 pb-2 [scroll-padding-inline:1.5rem] sm:px-12 sm:[scroll-padding-inline:3rem] lg:px-[max(3rem,calc((100vw-48rem)/2+3rem))]"
        aria-label={`${en} · ${local}`}
      >
        {ids.map((sid, i) => {
          const spot = getSpot(sid);
          if (!spot) return null;
          return (
            <li key={sid} className={`${SIZES[i % SIZES.length]} self-start`}>
              <button
                type="button"
                onClick={() => onOpen(sid)}
                className="group relative block h-full w-full overflow-hidden rounded-[20px] text-left text-white"
                aria-haspopup="dialog"
              >
                <Photo spotId={sid} decorative sizes="(min-width: 640px) 420px, 86vw" className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.04]" />
                <span className="absolute inset-0 bg-[linear-gradient(0deg,rgba(10,8,7,.72),rgba(10,8,7,0)_55%)]" />
                <span className="absolute inset-x-0 bottom-0 p-4">
                  <span className="font-latin block text-[10.5px] tracking-[0.3em] text-white/70">
                    {String(i + 1).padStart(2, "0")} · {tx(spot.area)}
                  </span>
                  <span className="font-display mt-1 block text-[19px] leading-snug">
                    {tx(spot.name)}
                    {liked(sid) && <Heart label={likedLabel} />}
                  </span>
                  {spot.winter.needsCheck && (
                    <span className="mt-2 inline-block rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] backdrop-blur">
                      {/* 年末営業が未確認 */}⚠︎ {tx({ ja: "年末は要確認", ko: "연말 확인 필요" })}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Heart({ label }: { label: string }) {
  return (
    <span className="ml-1.5 align-middle text-[13px] text-[#e2675b]" title={label} aria-label={label} data-testid="liked">
      ♥
    </span>
  );
}
