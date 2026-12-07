"use client";

import { useEffect, useRef, useState } from "react";
import { SPOT_IMAGES } from "@/data/images";
import { getSpot } from "@/data/spots";
import { useI18n } from "@/i18n/I18nProvider";
import { assetPath } from "@/lib/assetPath";

type Props = {
  spotId: string;
  /** <img sizes>。表示幅に応じて適切な解像度が選ばれる */
  sizes?: string;
  className?: string;
  priority?: boolean;
  /** 装飾目的（周囲に名前が書かれている）なら alt を空にする */
  decorative?: boolean;
  /** 右下に小さく撮影者を表示 */
  credit?: boolean;
  /** クレジットを上に置く（下に文字を重ねる写真用） */
  creditTop?: boolean;
};

/**
 * 候補の写真。
 * - Commons API が返した幅違いのサムネイルを srcset で使い分ける
 * - 読み込みに失敗したら、名前を置いた落ち着いた色面に切り替える
 */
export default function Photo({ spotId, sizes = "100vw", className = "", priority, decorative, credit, creditTop }: Props) {
  const { tx } = useI18n();
  const img = SPOT_IMAGES[spotId];
  const spot = getSpot(spotId);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0) setFailed(true);
  }, []);

  if (!img || failed) {
    return (
      <div
        className={`flex items-end bg-[linear-gradient(150deg,#e7e3da,#d6d0c4)] p-3 ${className}`}
        role={decorative ? undefined : "img"}
        aria-label={decorative ? undefined : spot ? tx(spot.name) : undefined}
        data-photo-fallback
      >
        {!decorative && (
          <span className="text-[12px] text-ink-2">{spot ? tx(spot.name) : ""}</span>
        )}
      </div>
    );
  }

  const srcSet = img.srcSet?.map((s) => `${assetPath(s.url)} ${s.w}w`).join(", ");
  return (
    <div className={`relative overflow-hidden bg-[#dcd7cd] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 静的書き出しのため通常の img を使用 */}
      <img
        ref={ref}
        src={assetPath(img.src)}
        srcSet={srcSet}
        sizes={sizes}
        alt={decorative ? "" : spot ? tx(spot.name) : ""}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        onError={() => setFailed(true)}
        className="absolute inset-0 h-full w-full object-cover"
        style={img.focus ? { objectPosition: img.focus } : undefined}
      />
      {credit && (
        <a
          href={img.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`absolute ${creditTop ? "top-2" : "bottom-1.5"} right-2.5 max-w-[70%] truncate text-[10.5px] text-white/80 [text-shadow:0_1px_2px_rgba(0,0,0,.6)]`}
        >
          © {img.credit} / {img.license}
        </a>
      )}
    </div>
  );
}
