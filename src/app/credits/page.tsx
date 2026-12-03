"use client";

import Link from "next/link";
import { SPOT_IMAGES } from "@/data/images";
import { getSpot } from "@/data/spots";
import { useStory } from "@/i18n/story";

const SCENE_NAMES: Record<string, { ja: string; ko: string }> = {
  "scene-river": { ja: "元安川（情景）", ko: "모토야스강 (풍경)" },
  "scene-river-2": { ja: "元安川（情景）", ko: "모토야스강 (풍경)" },
  "scene-ferry": { ja: "宮島フェリー（情景）", ko: "미야지마 페리 (풍경)" },
  "scene-ferry-2": { ja: "宮島フェリー（情景）", ko: "미야지마 페리 (풍경)" },
  "scene-torii-night": { ja: "夜の大鳥居（情景）", ko: "밤의 오토리이 (풍경)" },
};

/** 写真の出典とライセンスの一覧（すべて Wikimedia Commons の自由ライセンス画像） */
export default function CreditsPage() {
  const { lang, tx } = useStory();
  const entries = Object.entries(SPOT_IMAGES);
  return (
    <main className="story min-h-dvh px-6 pb-24 pt-20 sm:px-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="font-latin text-[12px] tracking-[0.3em] text-fog">
          ← HIROSHIMA — OUR STORY
        </Link>
        <h1 className="font-display mt-6 text-[30px]">{lang === "ja" ? "写真クレジット" : "사진 크레딧"}</h1>
        <p className="mt-3 text-[14px] leading-relaxed text-graphite">
          {lang === "ja"
            ? "このサイトの写真は、Wikimedia Commons で自由ライセンスのもと公開されているものです。各写真の作者・ライセンス・元ページは以下のとおりです。写真は加工せず、Commons のサムネイルを表示しています。"
            : "이 사이트의 사진은 Wikimedia Commons에서 자유 라이선스로 공개된 것들이에요. 각 사진의 작가·라이선스·원본 페이지는 아래와 같아요. 사진은 편집하지 않고 Commons의 썸네일을 그대로 보여 줘요."}
        </p>
        <ul className="mt-8 divide-y divide-night/10 border-y border-night/10" data-testid="credits-list">
          {entries.map(([id, img]) => {
            const spot = getSpot(id);
            const name = spot ? tx(spot.name) : SCENE_NAMES[id] ? tx(SCENE_NAMES[id]) : id;
            return (
              <li key={id} className="py-3 text-[13.5px]">
                <p className="font-medium">{name}</p>
                <p className="mt-0.5 text-graphite">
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
