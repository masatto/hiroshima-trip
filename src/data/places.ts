import type { L10n } from "./types";

/**
 * 地図に表示する地点。
 * 座標は国土地理院の地図（標準地図）と住所検索で確認した値。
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
  /** 地図のピンに添える短い名前（省略時は name） */
  short?: L10n;
  /** 主要な地点（地図で名前を優先して表示） */
  major?: boolean;
  /** spots.ts の候補ID（写真・紹介文の表示に使う） */
  spotId?: string;
  /** Google マップ検索語 */
  mapQuery: string;
};

export const PLACES: Place[] = [
  // ── 広島市内 ──
  // ホテルは公開データに入れない（端末内の非公開情報に座標があれば setPlaceOverlay で重ねる）
  {
    id: "station",
    view: "city",
    kind: "transit",
    lat: 34.3975,
    lon: 132.4755,
    name: { ja: "広島駅・ミナモア", ko: "히로시마역·미나모아" },
    short: { ja: "広島駅", ko: "히로시마역" },
    major: true,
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
    short: { ja: "原爆ドーム", ko: "원폭 돔" },
    major: true,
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
    short: { ja: "平和記念公園", ko: "평화기념공원" },
    major: true,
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
    short: { ja: "資料館", ko: "자료관" },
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
    short: { ja: "広島城", ko: "히로시마성" },
    major: true,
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
    short: { ja: "本通", ko: "혼도리" },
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
    short: { ja: "流川", ko: "나가레카와" },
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
    short: { ja: "ドリミネーション", ko: "드리미네이션" },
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
    short: { ja: "縮景園", ko: "슛케이엔" },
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
    short: { ja: "宮島口", ko: "미야지마구치" },
    major: true,
    mapQuery: "宮島口 フェリー乗り場",
  },
  {
    id: "miyajima-pier",
    view: "miyajima",
    kind: "transit",
    lat: 34.3024,
    lon: 132.3222,
    name: { ja: "宮島桟橋", ko: "미야지마 선착장" },
    short: { ja: "宮島桟橋", ko: "미야지마 선착장" },
    major: true,
    mapQuery: "宮島桟橋",
  },
  {
    id: "deer",
    view: "miyajima",
    kind: "sight",
    lat: 34.2999,
    lon: 132.3214,
    name: { ja: "鹿のいる海辺", ko: "사슴이 있는 바닷가" },
    short: { ja: "鹿の海辺", ko: "사슴 바닷가" },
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
    short: { ja: "表参道", ko: "오모테산도" },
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
    short: { ja: "町家通り", ko: "마치야 거리" },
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
    short: { ja: "厳島神社", ko: "이쓰쿠시마 신사" },
    major: true,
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
    short: { ja: "大鳥居", ko: "오토리이" },
    major: true,
    spotId: "itsukushima",
    mapQuery: "厳島神社 大鳥居",
  },
];

/**
 * 公開データにない地点（利用者が追加した地点、非公開情報のホテル）を重ねる。
 * 旅行計画のストアが計画・非公開情報を読み込んだ・変更したときに更新する（src/lib/plan/store.ts）。
 */
let overlay = new Map<string, Place>();
export function setPlaceOverlay(places: Place[]) {
  overlay = new Map(places.map((p) => [p.id, p]));
}

export const getPlace = (id: string): Place | undefined => overlay.get(id) ?? PLACES.find((p) => p.id === id);

/** 公開データ＋重ねた地点 */
export const allPlaces = (): Place[] => [...PLACES, ...overlay.values()];

/** 宮島（島と宮島口）付近なら宮島の地図、それ以外は市内の地図 */
export const viewForCoords = (lat: number, lon: number): MapView =>
  lat > 34.24 && lat < 34.33 && lon > 132.26 && lon < 132.345 ? "miyajima" : "city";

/** 広島市中心部から遠すぎる地点（地図に出さない） */
export const isFarAway = (lat: number, lon: number) => distanceM({ lat, lon }, { lat: 34.39, lon: 132.45 }) > 60_000;

/** 2地点間の直線距離（m） */
export function distanceM(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6_371_000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
