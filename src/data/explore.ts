import type { L10n } from "./types";

/**
 * 周辺検索（Google マップの検索 URL を開くだけ。店舗データは持たない）
 *
 * Google Maps URLs（https://developers.google.com/maps/documentation/urls/get-started）の
 * 検索 `https://www.google.com/maps/search/?api=1&query=...` には現在地を指定するパラメータがない。
 * そのため「エリア名＋カテゴリ」の検索語にする（例: 「宮島 カフェ」）。
 * 現在地は端末内で最寄りのエリアを選ぶためだけに使い、保存・送信しない。
 * 検索語は日本語固定（韓国語 UI でも日本の店名・地名に一致しやすいように）。
 */

export type ExploreArea = {
  id: string;
  name: L10n;
  /** 検索語に入れるエリア名（日本語） */
  q: string;
  lat: number;
  lon: number;
  island?: boolean;
};

export const EXPLORE_AREAS: ExploreArea[] = [
  { id: "hotel", name: { ja: "ホテル周辺（銀山町）", ko: "호텔 주변 (가나야마초)" }, q: "広島 銀山町", lat: 34.3921, lon: 132.4691 },
  { id: "station", name: { ja: "広島駅", ko: "히로시마역" }, q: "広島駅", lat: 34.3975, lon: 132.4755 },
  { id: "hondori", name: { ja: "本通・八丁堀", ko: "혼도리·핫초보리" }, q: "広島 本通", lat: 34.3935, lon: 132.4588 },
  { id: "peace", name: { ja: "平和記念公園", ko: "평화기념공원" }, q: "平和記念公園", lat: 34.3927, lon: 132.4525 },
  { id: "miyajimaguchi", name: { ja: "宮島口", ko: "미야지마구치" }, q: "宮島口", lat: 34.3118, lon: 132.3036 },
  { id: "miyajima", name: { ja: "宮島", ko: "미야지마" }, q: "宮島", lat: 34.2985, lon: 132.3215, island: true },
];

export type ExploreCategory = {
  id: string;
  name: L10n;
  /** 検索語（日本語） */
  q: string;
  /** 宮島・宮島口での検索語（交通など） */
  qIsland?: string;
};

export const EXPLORE_CATEGORIES: ExploreCategory[] = [
  { id: "restaurant", name: { ja: "レストラン", ko: "레스토랑" }, q: "レストラン" },
  { id: "cafe", name: { ja: "カフェ", ko: "카페" }, q: "カフェ" },
  { id: "izakaya", name: { ja: "居酒屋", ko: "이자카야" }, q: "居酒屋" },
  { id: "sights", name: { ja: "観光スポット", ko: "관광지" }, q: "観光スポット" },
  { id: "souvenir", name: { ja: "お土産", ko: "기념품" }, q: "お土産" },
  { id: "konbini", name: { ja: "コンビニ", ko: "편의점" }, q: "コンビニ" },
  { id: "toilet", name: { ja: "トイレ", ko: "화장실" }, q: "公衆トイレ" },
  { id: "transit", name: { ja: "駅・交通", ko: "역·교통" }, q: "駅", qIsland: "フェリー乗り場" },
];

/** 「宮島 カフェ」のような検索語 */
export function exploreQuery(area: ExploreArea | null, cat: ExploreCategory) {
  if (!area) return cat.q;
  const term = (area.island || area.id === "miyajimaguchi") && cat.qIsland ? cat.qIsland : cat.q;
  return `${area.q} ${term}`;
}

export const exploreUrl = (area: ExploreArea | null, cat: ExploreCategory) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(exploreQuery(area, cat))}`;

/** 2点間の距離（m） */
export function distanceM(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371e3;
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** この距離以内なら「現在地に近いエリア」とみなす */
export const NEAR_LIMIT_M = 2500;

export function nearestArea(pos: { lat: number; lon: number }) {
  let best: { area: ExploreArea; m: number } | null = null;
  for (const area of EXPLORE_AREAS) {
    const m = distanceM(pos, area);
    if (!best || m < best.m) best = { area, m };
  }
  return best && best.m <= NEAR_LIMIT_M ? best : null;
}
