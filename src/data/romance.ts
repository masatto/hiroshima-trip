import type { L10n } from "./types";

/**
 * 二人のためのメッセージ（Romantic Edition）。
 * 文章はすべてここで管理しています。画面の部品（components/app/…）を触らずに、この中の文字だけ書き換えれば反映されます。
 *
 * 注意：GitHub Pages の公開サイトです。ここに書いた文章は誰でも読めます（「隠し」ラブレターや日付による表示の切り替えは
 * アクセス制限ではありません）。氏名・予約番号・個人を特定できる情報、非公開にしたい内容は書かないでください。
 */

/** Home のタイトルまわり */
export const HERO = {
  /** 手書き風の小さな見出し */
  kicker: "Made for you ♡",
  /** 英字タイトル（2行に分けて表示） */
  title: ["Hiroshima,", "with you."] as const,
  /** サブタイトル（日韓を両方表示） */
  subtitle: { ko: "너와 함께하는 히로시마", ja: "君と一緒に旅する広島" },
  /** ポラロイド写真の下の手書き風キャプション（写真は spots.ts の写真。二人で撮った写真ではないので、場所名だけ） */
  polaroidCaption: "Miyajima, Hiroshima",
};

/** Home の短いメッセージ */
export const HOME_MESSAGE: L10n = {
  ko: "어디를 가느냐보다 누구와 함께하느냐가 더 중요하니까.",
  ja: "どこへ行くかより、誰と行くかが大切だから。",
};

/** 各日の Chapter（日程ページのヘッダーと Home の3日間の紹介） */
export const CHAPTERS: { title: string; message: L10n }[] = [
  {
    title: "Where my story began.",
    message: { ko: "내가 자란 곳을 너에게 보여주는 날.", ja: "僕が育った街を君に見せる日。" },
  },
  {
    title: "A day with you.",
    message: { ko: "너와 함께 걷는 겨울의 미야지마.", ja: "君と歩く、冬の宮島。" },
  },
  {
    title: "One more memory.",
    message: { ko: "우리의 추억 하나 더.", ja: "また一つ、二人の思い出。" },
  },
];

/** 旅行当日（日本時間の日付）の日替わりメッセージ。LIVE 画面の先頭に小さく表示 */
export const DAILY_MESSAGES: Record<string, L10n> = {
  "2026-12-28": { ko: "드디어 우리 여행 시작이다.", ja: "いよいよ二人の旅の始まり。" },
  "2026-12-29": { ko: "오늘도 너와 예쁜 추억을 만들자.", ja: "今日も君と素敵な思い出を作ろう。" },
  "2026-12-30": { ko: "이번 여행도 오래오래 기억하자. 다음에도 함께 여행 가자 ♡", ja: "今回の旅行もずっと覚えていようね。また一緒に旅行しよう♡" },
};

/**
 * 予定に添える手書き風のひとこと（予定の id → 文章）。すべての予定に付ける必要はありません。
 * 原爆ドーム・平和記念公園・平和記念資料館など、追悼の場所には付けないでください。
 */
export const ITEM_NOTES: Record<string, L10n> = {
  "d2-shrine": { ko: "여기서 같이 사진 찍자 ♡", ja: "ここで一緒に写真撮ろうね ♡" },
  "d2-oysters": { ko: "맛있는 거 잔뜩 먹자!", ja: "おいしいものをたくさん食べよう！" },
  "d2-dreamination": { ko: "둘이서 보는 겨울 일루미네이션", ja: "二人で見る冬のイルミネーション" },
};

/** 追悼の場所（恋愛の演出をしない）。ITEM_NOTES に入っていてもここにあれば表示しない */
export const SOLEMN_ITEMS = new Set(["d1-dome", "d1-park", "d1-museum"]);

/** 隠しラブレター（Home の封筒をタップすると開く） */
export const LETTER = {
  /** 手書き風の英字タイトル */
  title: "To you, with love",
  /** 本文（段落ごと。最後の段落は手書き風の文字で右寄せに表示。段落の追加・削除もこの配列だけで反映されます） */
  body: {
    ko: [
      "이번에는 내가 자란 곳을 너에게 보여줄 수 있어서 정말 좋아.",
      "내가 어릴 때부터 익숙했던 풍경을 이번에는 너와 함께 볼 수 있다는 게 참 특별하게 느껴져.",
      "네가 좋아할 만한 곳들을 생각하면서 이 여행을 준비했어.",
      "히로시마에서도 우리만의 예쁜 추억을 많이 만들자.",
      "사랑해 ♡",
    ],
    ja: [
      "今回は僕が育った街を君に見せられるのが本当に嬉しい。",
      "子どもの頃から見慣れていた景色を、今度は君と一緒に見られることが、とても特別に感じる。",
      "君が好きそうな場所を考えながら、この旅行を準備したよ。",
      "広島でも二人だけの素敵な思い出をたくさん作ろうね。",
      "愛してる ♡",
    ],
  } satisfies Record<"ko" | "ja", string[]>,
};

/** 旅行後（2026/12/31 以降）の Home */
export const ENDING = {
  title: "Until our next adventure.",
  message: { ko: "다음에는 우리 어디로 갈까?", ja: "次は二人でどこに行こうか？" } satisfies L10n,
};

/**
 * 旅行後に追加する、二人で撮った写真（旅行後の Home に「Our memories」として表示）。
 * いまは空です。実際の写真がないうちは、何も表示しません（架空の思い出は出さない）。
 *
 * 追加のしかた：
 *  1. 写真を public/memories/ に置く（例：public/memories/miyajima.jpg。長辺 1600px 程度、位置情報などのメタデータは削除）
 *  2. 下の配列に { src: "/memories/miyajima.jpg", caption: { ko: "…", ja: "…" }, date: "2026-12-29" } を追加
 *  3. 公開サイトなので、ほかの人に見られて困る写真は入れない
 */
export type MemoryPhoto = { src: string; caption: L10n; date: string };
export const MEMORY_PHOTOS: MemoryPhoto[] = [];
