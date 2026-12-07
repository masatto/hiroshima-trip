"use client";

import Link from "next/link";
import { SPOT_IMAGES } from "@/data/images";
import { getSpot } from "@/data/spots";
import { useApp } from "@/i18n/app";

/** 写真の出典とライセンスの一覧（すべて Wikimedia Commons の自由ライセンス画像） */
export default function CreditsPage() {
  const { lang, tx } = useApp();
  const entries = Object.entries(SPOT_IMAGES);
  return (
    <main className="app min-h-dvh px-5 pb-24 pt-[calc(1.5rem+env(safe-area-inset-top))] sm:px-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/#stay" className="font-latin text-[13px] font-semibold">
          ← HIROSHIMA 2026
        </Link>
        <h1 className="mt-6 text-[26px] font-semibold tracking-[-0.01em]">{lang === "ja" ? "写真クレジット" : "사진 크레딧"}</h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">
          {lang === "ja"
            ? "写真はすべて Wikimedia Commons の自由ライセンス画像です。表示を安定させるため、縮小して WebP 形式に変換したものをこのサイトから配信しています（それ以外の加工はしていません）。"
            : "사진은 모두 Wikimedia Commons의 자유 라이선스 이미지예요. 안정적으로 표시하기 위해 크기를 줄이고 WebP 형식으로 변환해 이 사이트에서 제공해요 (그 외 편집은 하지 않았어요)."}
        </p>
        <ul className="mt-8 divide-y divide-hair border-y border-hair" data-testid="credits-list">
          {entries.map(([id, img]) => {
            const spot = getSpot(id);
            const name = spot ? tx(spot.name) : img.caption ? tx(img.caption) : id;
            return (
              <li key={id} className="py-3 text-[13.5px]">
                <p className="font-medium">{name}</p>
                <p className="mt-0.5 text-ink-2">
                  © {img.credit} · {img.license} ·{" "}
                  <a href={img.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                    Wikimedia Commons ↗
                  </a>
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
