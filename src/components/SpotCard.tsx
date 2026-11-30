"use client";

import { groupLabel } from "@/data/groups";
import type { Rating, Spot } from "@/data/types";
import { useI18n } from "@/i18n/I18nProvider";
import { RATING_EMOJI, useAnswers } from "@/lib/answers";
import RatingButtons, { useRatingLabel } from "./RatingButtons";
import SpotImage, { PhotoCredit } from "./SpotImage";

const CARD_STATE: Record<Rating, string> = {
  must: "border-wine ring-2 ring-wine/70",
  want: "border-[#b8624f] ring-2 ring-[#b8624f]/50",
  maybe: "border-[#b8955a] ring-1 ring-[#b8955a]/50",
  no: "border-sand opacity-70",
};

const BADGE: Record<Rating, string> = {
  must: "bg-wine text-white",
  want: "bg-[#b8624f] text-white",
  maybe: "bg-[#b8955a] text-white",
  no: "bg-muted text-white",
};

export default function SpotCard({ spot, priority }: { spot: Spot; priority?: boolean }) {
  const { t, tx } = useI18n();
  const { answers, setRating } = useAnswers();
  const ratingLabel = useRatingLabel();
  const rating = answers.ratings[spot.id];
  const isFood = spot.group === "food";
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(spot.mapQuery)}`;

  return (
    <article
      id={`spot-${spot.id}`}
      data-testid="spot-card"
      data-spot-id={spot.id}
      data-rating={rating ?? "none"}
      className={`overflow-hidden rounded-[28px] border bg-white shadow-[0_6px_24px_-12px_rgba(59,47,42,0.25)] transition-[opacity,box-shadow] ${
        rating ? CARD_STATE[rating] : "border-beige"
      }`}
    >
      <div className="relative">
        <div className={rating === "no" ? "grayscale-[60%]" : ""}>
          <SpotImage spot={spot} priority={priority} />
        </div>
        <span className="absolute left-3 top-3 rounded-full bg-ivory/90 px-3 py-1 text-[12px] font-medium text-ink backdrop-blur">
          {spot.emoji} {tx(groupLabel(spot.group))}
        </span>
        {rating && (
          <span
            data-testid="card-badge"
            className={`absolute right-3 top-3 rounded-full px-3 py-1 text-[12px] font-bold shadow ${BADGE[rating]}`}
          >
            {RATING_EMOJI[rating]} {ratingLabel(rating, isFood)}
          </span>
        )}
      </div>
      <PhotoCredit spot={spot} />

      <div className="space-y-4 px-5 pb-5 pt-3">
        <div>
          <h3 className="font-display text-[22px] leading-snug text-ink">{tx(spot.name)}</h3>
          <p className="mt-0.5 text-[13px] text-muted">
            📍 {t.card.area}: {tx(spot.area)}
          </p>
        </div>

        <p className="text-[15px] leading-relaxed">{tx(spot.description)}</p>

        <div className="rounded-2xl bg-wine-soft/60 px-4 py-3">
          <p className="text-[12px] font-bold text-wine">✨ {t.card.highlight}</p>
          <p className="mt-1 text-[14px] leading-relaxed">{tx(spot.highlight)}</p>
        </div>

        <dl className="grid grid-cols-2 gap-2 text-[13px]">
          <div className="rounded-2xl bg-cream px-3 py-2.5">
            <dt className="text-[11px] text-muted">⏱ {t.card.duration}</dt>
            <dd className="mt-0.5 font-medium leading-snug">{tx(spot.duration)}</dd>
          </div>
          <div className="rounded-2xl bg-cream px-3 py-2.5">
            <dt className="text-[11px] text-muted">🚃 {t.card.access}</dt>
            <dd className="mt-0.5 font-medium leading-snug">{tx(spot.access)}</dd>
          </div>
        </dl>

        <div className="rounded-2xl border border-[#e8d6b4] bg-amber-note px-4 py-3">
          <p className="flex flex-wrap items-center gap-2 text-[12px] font-bold text-[#8a6326]">
            ❄️ {t.card.winter}
            {spot.winter.needsCheck && (
              <span className="rounded-full bg-[#8a6326] px-2 py-0.5 text-[11px] text-white">
                {t.card.needsCheck}
              </span>
            )}
          </p>
          <p className="mt-1 text-[13px] leading-relaxed">{tx(spot.winter.note)}</p>
        </div>

        <div className="flex flex-wrap gap-2 text-[13px]">
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-1 rounded-full border border-sand px-4 font-medium text-ink"
          >
            🗺️ {t.card.map}
          </a>
          {spot.officialUrl && (
            <a
              href={spot.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1 rounded-full border border-sand px-4 font-medium text-ink"
            >
              🔗 {t.card.official}
            </a>
          )}
        </div>

        <div className="border-t border-beige pt-4">
          <RatingButtons
            value={rating}
            isFood={isFood}
            spotName={tx(spot.name)}
            onChange={(r) => setRating(spot.id, r)}
          />
        </div>
      </div>
    </article>
  );
}
