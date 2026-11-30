"use client";

import type { Rating } from "@/data/types";
import { useI18n } from "@/i18n/I18nProvider";
import { RATING_EMOJI, RATINGS } from "@/lib/answers";

/** 回答ボタンの選択時スタイル */
const SELECTED: Record<Rating, string> = {
  must: "border-wine bg-wine text-white",
  want: "border-[#b8624f] bg-[#b8624f] text-white",
  maybe: "border-[#b8955a] bg-[#b8955a] text-white",
  no: "border-muted bg-muted text-white",
};

export function useRatingLabel() {
  const { t } = useI18n();
  return (r: Rating, isFood: boolean) =>
    isFood && r === "must" ? t.rating.mustFood : isFood && r === "want" ? t.rating.wantFood : t.rating[r];
}

type Props = {
  value?: Rating;
  isFood: boolean;
  spotName: string;
  onChange: (r: Rating | null) => void;
};

export default function RatingButtons({ value, isFood, spotName, onChange }: Props) {
  const { t } = useI18n();
  const label = useRatingLabel();
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-medium text-muted">
        {isFood ? t.rating.questionFood : t.rating.question}
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {RATINGS.map((r) => {
          const selected = value === r;
          return (
            <button
              key={r}
              type="button"
              data-rating={r}
              aria-pressed={selected}
              aria-label={`${spotName}: ${label(r, isFood)}`}
              onClick={() => onChange(selected ? null : r)}
              className={`flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border px-2 py-2 text-[14px] font-medium leading-tight transition-colors ${
                selected ? SELECTED[r] : "border-sand bg-white text-ink active:bg-cream"
              }`}
            >
              <span aria-hidden>{RATING_EMOJI[r]}</span>
              <span>{label(r, isFood)}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
