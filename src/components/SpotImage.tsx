"use client";

import type { Spot } from "@/data/types";
import { useI18n } from "@/i18n/I18nProvider";
import { assetPath } from "@/lib/assetPath";

/** 候補の写真。写真がない場合は絵文字のプレースホルダーを表示する。 */
export default function SpotImage({ spot, priority = false }: { spot: Spot; priority?: boolean }) {
  const { t, tx } = useI18n();
  if (!spot.image) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-cream to-beige">
        <span aria-hidden className="text-6xl">
          {spot.emoji}
        </span>
        <span className="text-[12px] text-muted">{t.card.noPhoto}</span>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 静的書き出しのため通常の img を使用
    <img
      src={assetPath(spot.image.src)}
      alt={tx(spot.name)}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className="aspect-[4/3] w-full bg-beige object-cover"
    />
  );
}

export function PhotoCredit({ spot }: { spot: Spot }) {
  const { t } = useI18n();
  if (!spot.image) return null;
  return (
    <p className="truncate px-4 pt-1.5 text-[10.5px] text-muted/80">
      {t.card.photo}:{" "}
      <a href={spot.image.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">
        {spot.image.credit}
      </a>{" "}
      / {spot.image.license}
    </p>
  );
}
