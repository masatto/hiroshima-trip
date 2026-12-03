import type { L10n } from "./types";

/**
 * 地図に表示する地点。
 * 座標は国土地理院の地図（標準地図）と住所検索で確認した値（ホテルは住所「中区銀山町10-17」の位置）。
 * 入口や建物の中心とは数十m程度ずれることがある。
 */
export type MapView = "city" | "miyajima";
export type PlaceKind = "hotel" | "sight" | "food" | "transit" | "area";

export type Place = {
  id: string;
  view: MapView;
  kind: PlaceKind;
  lat: number;
  lon: number;
  name: L10n;
  /** spots.ts の候補ID（写真・紹介文の表示に使う） */
  spotId?: string;
  /** Google マップ検索語 */
  mapQuery: string;
};

export const PLACES: Place[] = [
  // ── 広島市内 ──
  {
    id: "hotel",
    view: "city",
    kind: "hotel",
    lat: 34.391933,
    lon: 132.46698,
    name: { ja: "ホテル（銀山町）", ko: "호텔 (가나야마초)" },
    mapQuery: "クインテッサホテル広島銀山町",
  },
  {
    id: "station",
    view: "city",
    kind: "transit",
    lat: 34.3975,
    lon: 132.4755,
    name: { ja: "広島駅・ミナモア", ko: "히로시마역·미나모아" },
    spotId: "hiroshima-station",
    mapQuery: "広島駅",
  },
  {
    id: "dome",
    view: "city",
    kind: "sight",
    lat: 34.3955,
    lon: 132.4536,
    name: { ja: "原爆ドーム", ko: "원폭 돔" },
    spotId: "atomic-bomb-dome",
    mapQuery: "原爆ドーム",
  },
  {
    id: "peace-park",
    view: "city",
    kind: "sight",
    lat: 34.3927,
    lon: 132.4525,
    name: { ja: "平和記念公園", ko: "평화기념공원" },
    spotId: "peace-park",
    mapQuery: "平和記念公園 広島",
  },
  {
    id: "museum",
    view: "city",
    kind: "sight",
    lat: 34.3916,
    lon: 132.4521,
    name: { ja: "平和記念資料館", ko: "평화기념자료관" },
    spotId: "peace-museum",
    mapQuery: "広島平和記念資料館",
  },
  {
    id: "castle",
    view: "city",
    kind: "sight",
    lat: 34.4027,
    lon: 132.4594,
    name: { ja: "広島城", ko: "히로시마성" },
    spotId: "hiroshima-castle",
    mapQuery: "広島城",
  },
  {
    id: "hondori",
    view: "city",
    kind: "area",
    lat: 34.3936,
    lon: 132.4588,
    name: { ja: "本通・紙屋町", ko: "혼도리·가미야초" },
    spotId: "hondori",
    mapQuery: "広島本通商店街",
  },
  {
    id: "nagarekawa",
    view: "city",
    kind: "food",
    lat: 34.3925,
    lon: 132.4652,
    name: { ja: "流川（居酒屋街）", ko: "나가레카와 (이자카야 거리)" },
    spotId: "izakaya",
    mapQuery: "広島 流川",
  },
  {
    id: "dreamination",
    view: "city",
    kind: "sight",
    lat: 34.3895,
    lon: 132.4605,
    name: { ja: "ドリミネーション（平和大通り）", ko: "드리미네이션 (평화대로)" },
    spotId: "dreamination",
    mapQuery: "ひろしまドリミネーション 平和大通り",
  },
  {
    id: "shukkeien",
    view: "city",
    kind: "sight",
    lat: 34.4005,
    lon: 132.4676,
    name: { ja: "縮景園", ko: "슛케이엔" },
    spotId: "shukkeien",
    mapQuery: "縮景園",
  },

  // ── 宮島 ──
  {
    id: "miyajimaguchi",
    view: "miyajima",
    kind: "transit",
    lat: 34.3118,
    lon: 132.3036,
    name: { ja: "宮島口（JR・フェリー乗り場）", ko: "미야지마구치 (JR·페리 선착장)" },
    mapQuery: "宮島口 フェリー乗り場",
  },
  {
    id: "miyajima-pier",
    view: "miyajima",
    kind: "transit",
    lat: 34.3024,
    lon: 132.3222,
    name: { ja: "宮島桟橋", ko: "미야지마 선착장" },
    mapQuery: "宮島桟橋",
  },
  {
    id: "deer",
    view: "miyajima",
    kind: "sight",
    lat: 34.2999,
    lon: 132.3214,
    name: { ja: "鹿のいる海辺", ko: "사슴이 있는 바닷가" },
    spotId: "deer",
    mapQuery: "宮島 御笠浜",
  },
  {
    id: "omotesando",
    view: "miyajima",
    kind: "food",
    lat: 34.2992,
    lon: 132.3218,
    name: { ja: "表参道商店街", ko: "오모테산도 상점가" },
    spotId: "omotesando",
    mapQuery: "宮島 表参道商店街",
  },
  {
    id: "machiya",
    view: "miyajima",
    kind: "food",
    lat: 34.2979,
    lon: 132.3226,
    name: { ja: "町家通り（カフェ）", ko: "마치야 거리 (카페)" },
    spotId: "miyajima-cafe",
    mapQuery: "宮島 町家通り",
  },
  {
    id: "itsukushima",
    view: "miyajima",
    kind: "sight",
    lat: 34.2961,
    lon: 132.3199,
    name: { ja: "厳島神社", ko: "이쓰쿠시마 신사" },
    spotId: "itsukushima",
    mapQuery: "厳島神社",
  },
  {
    id: "otorii",
    view: "miyajima",
    kind: "sight",
    lat: 34.2966,
    lon: 132.3183,
    name: { ja: "大鳥居", ko: "오토리이" },
    spotId: "itsukushima",
    mapQuery: "厳島神社 大鳥居",
  },
];

export const getPlace = (id: string) => PLACES.find((p) => p.id === id);

/** 2地点間の直線距離（m） */
export function distanceM(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6_371_000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
