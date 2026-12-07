import type { L10n } from "./types";

/**
 * 旅行の基本情報と3日間のストーリー。
 * - status: fixed（確定）/ plan（予定）/ free（その日の気分で）
 * - 時刻は確定しているものだけ書く（新幹線は予約済みの時刻のみ。ほかの時刻は固定しない）
 */

export type ItemStatus = "fixed" | "plan" | "free";
export type PeriodId = "morning" | "noon" | "afternoon" | "evening" | "night";

export type TripItem = {
  id: string;
  status: ItemStatus;
  title: L10n;
  note?: L10n;
  time?: L10n;
  /** 写真・詳細表示に使う候補ID */
  spotId?: string;
  /** 地図の地点ID */
  placeId?: string;
  /** 押したときに開く道具（フェリー時刻など） */
  tool?: "ferry-to-island" | "ferry-to-mainland";
};

export type TripPeriod = {
  id: PeriodId;
  items: TripItem[];
};

export type RouteSegment = { from: string; to: string; mode: "walk" | "tram" | "train" | "ferry" };

export type TripDay = {
  index: number;
  date: string;
  weekday: L10n;
  /** その日の行き先（事実だけを短く） */
  title: L10n;
  /** 日の写真（spots の id） */
  cover: string;
  /** 天気予報の地点 */
  area: "city" | "miyajima";
  /** 周辺検索の初期エリア（explore.ts） */
  exploreArea: string;
  periods: TripPeriod[];
  route: RouteSegment[];
};

export const HOTEL = {
  name: { ja: "クインテッサホテル広島銀山町", ko: "퀸테사 호텔 히로시마 가나야마초" },
  officialName: "クインテッサホテル広島銀山町",
  address: { ja: "〒730-0022 広島県広島市中区銀山町10-17", ko: "〒730-0022 히로시마현 히로시마시 나카구 가나야마초 10-17" },
  addressJa: "〒730-0022 広島県広島市中区銀山町10-17",
  access: {
    ja: "路面電車「銀山町」電停から徒歩約3分／広島駅から車で約5分",
    ko: "노면전차 '가나야마초' 정류장에서 도보 약 3분 / 히로시마역에서 차로 약 5분",
  },
  checkIn: { ja: "15:00〜27:00（翌3:00）", ko: "15:00~27:00 (다음 날 3:00)" },
  checkOut: { ja: "11:00", ko: "11:00" },
  nights: { ja: "12/28（月）〜12/30（水） 2泊", ko: "12/28(월)~12/30(수) 2박" },
  timeNote: {
    ja: "時間は宿泊プランによって異なる場合あり（楽天トラベル掲載情報）",
    ko: "시간은 숙박 플랜에 따라 다를 수 있어요 (라쿠텐 트래블 게재 정보)",
  },
  luggageNote: {
    ja: "チェックイン前の荷物預かり：要確認",
    ko: "체크인 전 짐 보관: 확인 필요",
  },
  bookingUrl: "https://travel.rakuten.co.jp/HOTEL/196226/196226.html",
  mapQuery: "クインテッサホテル広島銀山町",
};

/**
 * 新幹線（往復とも予約済み・確定）。予約番号などの個人情報は書かない。
 * 日程の項目と「宿・交通」の両方でここを参照する。
 */
export const SHINKANSEN = {
  go: {
    date: "2026-12-28",
    from: { ja: "新大阪", ko: "신오사카" },
    to: { ja: "広島", ko: "히로시마" },
    dep: "09:29",
    arr: "10:55",
  },
  back: {
    date: "2026-12-30",
    from: { ja: "広島", ko: "히로시마" },
    to: { ja: "新大阪", ko: "신오사카" },
    dep: "18:29",
    arr: "19:56",
  },
};
export type Train = (typeof SHINKANSEN)["go"];
/** "09:29 → 10:55" */
export const trainTime = (tr: Train): L10n => ({ ja: `${tr.dep} → ${tr.arr}`, ko: `${tr.dep} → ${tr.arr}` });
/** "新大阪発 → 広島着" */
export const trainRoute = (tr: Train): L10n => ({
  ja: `${tr.from.ja}発 → ${tr.to.ja}着`,
  ko: `${tr.from.ko} 출발 → ${tr.to.ko} 도착`,
});

export const DAYS: TripDay[] = [
  {
    index: 0,
    date: "2026-12-28",
    weekday: { ja: "月", ko: "월" },
    title: { ja: "広島市内・平和記念公園", ko: "히로시마 시내·평화기념공원" },
    cover: "hiroshima-river",
    area: "city",
    exploreArea: "hotel",
    periods: [
      {
        id: "morning",
        items: [
          {
            id: "d1-shinkansen",
            status: "fixed",
            title: { ja: "新幹線で広島へ", ko: "신칸센으로 히로시마로" },
            time: trainTime(SHINKANSEN.go),
            note: trainRoute(SHINKANSEN.go),
            placeId: "station",
          },
        ],
      },
      {
        id: "noon",
        items: [
          {
            id: "d1-tsukemen",
            status: "plan",
            title: { ja: "広島つけ麺", ko: "히로시마 츠케멘" },
            note: { ja: "広島駅周辺で。店は未定", ko: "히로시마역 주변에서. 가게는 미정" },
            spotId: "tsukemen",
            placeId: "station",
          },
          {
            id: "d1-luggage",
            status: "plan",
            title: { ja: "ホテルに荷物を預ける", ko: "호텔에 짐 맡기기" },
            note: { ja: "チェックイン前の預かり可否は要確認", ko: "체크인 전 보관 가능 여부 확인 필요" },
            placeId: "hotel",
          },
        ],
      },
      {
        id: "afternoon",
        items: [
          {
            id: "d1-dome",
            status: "plan",
            title: { ja: "原爆ドーム", ko: "원폭 돔" },
            spotId: "atomic-bomb-dome",
            placeId: "dome",
          },
          {
            id: "d1-park",
            status: "plan",
            title: { ja: "平和記念公園", ko: "평화기념공원" },
            spotId: "peace-park",
            placeId: "peace-park",
          },
          {
            id: "d1-museum",
            status: "plan",
            title: { ja: "平和記念資料館", ko: "평화기념자료관" },
            note: {
              ja: "12/30・31は休館。閉館時刻は要確認",
              ko: "12/30·31 휴관. 폐관 시간 확인 필요",
            },
            spotId: "peace-museum",
            placeId: "museum",
          },
          {
            id: "d1-cafe",
            status: "free",
            title: { ja: "カフェ", ko: "카페" },
            note: { ja: "見学後に休憩", ko: "관람 후 휴식" },
          },
        ],
      },
      {
        id: "evening",
        items: [
          {
            id: "d1-checkin",
            status: "fixed",
            title: { ja: "ホテルにチェックイン", ko: "호텔 체크인" },
            time: { ja: "15:00〜", ko: "15:00~" },
            placeId: "hotel",
          },
          {
            id: "d1-rest",
            status: "free",
            title: { ja: "休憩", ko: "휴식" },
          },
        ],
      },
      {
        id: "night",
        items: [
          {
            id: "d1-family",
            status: "fixed",
            title: { ja: "家族との夕食", ko: "가족과 저녁 식사" },
            note: { ja: "広島お好み焼き", ko: "히로시마 오코노미야키" },
            spotId: "okonomiyaki",
          },
        ],
      },
    ],
    route: [
      { from: "station", to: "hotel", mode: "tram" },
      { from: "hotel", to: "dome", mode: "tram" },
      { from: "dome", to: "peace-park", mode: "walk" },
      { from: "peace-park", to: "museum", mode: "walk" },
      { from: "museum", to: "hotel", mode: "tram" },
    ],
  },
  {
    index: 1,
    date: "2026-12-29",
    weekday: { ja: "火", ko: "화" },
    title: { ja: "宮島", ko: "미야지마" },
    cover: "miyajima-pagoda",
    area: "miyajima",
    exploreArea: "miyajima",
    periods: [
      {
        id: "morning",
        items: [
          {
            id: "d2-to-miyajimaguchi",
            status: "plan",
            title: { ja: "宮島口へ", ko: "미야지마구치로" },
            note: { ja: "広島駅から JR で約25〜30分", ko: "히로시마역에서 JR로 약 25~30분" },
            placeId: "miyajimaguchi",
          },
          {
            id: "d2-ferry",
            status: "plan",
            title: { ja: "フェリーで宮島へ", ko: "페리로 미야지마로" },
            note: { ja: "約10分。デッキから大鳥居が見える", ko: "약 10분. 갑판에서 오토리이가 보임" },
            placeId: "miyajima-pier",
            tool: "ferry-to-island",
          },
          {
            id: "d2-shrine",
            status: "plan",
            title: { ja: "厳島神社・大鳥居", ko: "이쓰쿠시마 신사·오토리이" },
            note: { ja: "潮位で景色が変わる", ko: "물때에 따라 풍경이 달라짐" },
            spotId: "itsukushima",
            placeId: "itsukushima",
          },
          {
            id: "d2-deer",
            status: "free",
            title: { ja: "鹿のいる海辺", ko: "사슴이 있는 바닷가" },
            spotId: "deer",
            placeId: "deer",
          },
        ],
      },
      {
        id: "afternoon",
        items: [
          {
            id: "d2-oysters",
            status: "plan",
            title: { ja: "焼き牡蠣", ko: "구운 굴" },
            spotId: "grilled-oysters",
            placeId: "omotesando",
          },
          {
            id: "d2-omotesando",
            status: "plan",
            title: { ja: "表参道商店街", ko: "오모테산도 상점가" },
            spotId: "omotesando",
            placeId: "omotesando",
          },
          {
            id: "d2-agemomiji",
            status: "free",
            title: { ja: "揚げもみじ", ko: "아게모미지" },
            spotId: "age-momiji",
            placeId: "omotesando",
          },
          {
            id: "d2-cafe",
            status: "free",
            title: { ja: "カフェ", ko: "카페" },
            spotId: "miyajima-cafe",
            placeId: "machiya",
          },
          {
            id: "d2-return",
            status: "plan",
            title: { ja: "市内へ戻る", ko: "시내로 복귀" },
            placeId: "miyajima-pier",
            tool: "ferry-to-mainland",
          },
        ],
      },
      {
        id: "evening",
        items: [
          {
            id: "d2-rest",
            status: "free",
            title: { ja: "ホテルで休憩", ko: "호텔에서 휴식" },
            placeId: "hotel",
          },
        ],
      },
      {
        id: "night",
        items: [
          {
            id: "d2-izakaya",
            status: "plan",
            title: { ja: "居酒屋", ko: "이자카야" },
            note: { ja: "店は当日決定。年末は予約推奨", ko: "가게는 당일 결정. 연말은 예약 권장" },
            spotId: "izakaya",
            placeId: "nagarekawa",
          },
          {
            id: "d2-sake",
            status: "free",
            title: { ja: "地酒・郷土料理", ko: "지역 사케·향토 요리" },
            note: { ja: "牡蠣・小イワシ・がんすなど", ko: "굴·작은 정어리·간스 등" },
          },
          {
            id: "d2-dreamination",
            status: "plan",
            title: { ja: "ひろしまドリミネーション", ko: "히로시마 드리미네이션" },
            time: { ja: "17:30〜22:30 点灯", ko: "17:30~22:30 점등" },
            spotId: "dreamination",
            placeId: "dreamination",
          },
        ],
      },
    ],
    route: [
      { from: "hotel", to: "station", mode: "tram" },
      { from: "miyajimaguchi", to: "miyajima-pier", mode: "ferry" },
      { from: "miyajima-pier", to: "deer", mode: "walk" },
      { from: "deer", to: "itsukushima", mode: "walk" },
      { from: "itsukushima", to: "machiya", mode: "walk" },
      { from: "machiya", to: "omotesando", mode: "walk" },
      { from: "omotesando", to: "miyajima-pier", mode: "walk" },
      { from: "hotel", to: "nagarekawa", mode: "walk" },
      { from: "nagarekawa", to: "dreamination", mode: "walk" },
      { from: "dreamination", to: "hotel", mode: "walk" },
    ],
  },
  {
    index: 2,
    date: "2026-12-30",
    weekday: { ja: "水", ko: "수" },
    title: { ja: "広島城・本通", ko: "히로시마성·혼도리" },
    cover: "hiroshima-castle",
    area: "city",
    exploreArea: "hondori",
    periods: [
      {
        id: "morning",
        items: [
          {
            id: "d3-checkout",
            status: "fixed",
            title: { ja: "ホテルをチェックアウト", ko: "호텔 체크아웃" },
            time: { ja: "〜11:00", ko: "~11:00" },
            placeId: "hotel",
          },
          {
            id: "d3-castle",
            status: "plan",
            title: { ja: "広島城（外観）", ko: "히로시마성 (외관)" },
            note: {
              ja: "天守は2026年3月に閉城。外観のみ",
              ko: "천수각은 2026년 3월 폐쇄. 외관만 관람",
            },
            spotId: "hiroshima-castle",
            placeId: "castle",
          },
        ],
      },
      {
        id: "afternoon",
        items: [
          {
            id: "d3-hondori",
            status: "plan",
            title: { ja: "本通・紙屋町", ko: "혼도리·가미야초" },
            spotId: "hondori",
            placeId: "hondori",
          },
          {
            id: "d3-tantan",
            status: "plan",
            title: { ja: "汁なし担担麺", ko: "국물 없는 탄탄면" },
            spotId: "shirunashi",
          },
          {
            id: "d3-cafe",
            status: "free",
            title: { ja: "カフェ", ko: "카페" },
          },
          {
            id: "d3-memories",
            status: "free",
            title: { ja: "自由散策", ko: "자유 산책" },
            note: {
              ja: "地元のなじみの場所を散策",
              ko: "현지인이 아는 동네 산책",
            },
          },
        ],
      },
      {
        id: "evening",
        items: [
          {
            id: "d3-station",
            status: "plan",
            title: { ja: "広島駅へ移動", ko: "히로시마역으로 이동" },
            note: { ja: "新幹線に間に合うよう夕方に", ko: "신칸센 시간에 맞춰 저녁에" },
            spotId: "hiroshima-station",
            placeId: "station",
          },
          {
            id: "d3-souvenir",
            status: "plan",
            title: { ja: "お土産（ミナモアなど）", ko: "기념품 (미나모아 등)" },
            note: { ja: "もみじ饅頭など", ko: "모미지만주 등" },
            spotId: "momiji-manju",
            placeId: "station",
          },
          {
            id: "d3-shinkansen",
            status: "fixed",
            title: { ja: "新幹線で新大阪へ", ko: "신칸센으로 신오사카로" },
            time: trainTime(SHINKANSEN.back),
            note: trainRoute(SHINKANSEN.back),
            placeId: "station",
          },
        ],
      },
    ],
    route: [
      { from: "hotel", to: "castle", mode: "tram" },
      { from: "castle", to: "hondori", mode: "walk" },
      { from: "hondori", to: "station", mode: "tram" },
    ],
  },
];

/** 余裕があれば楽しみたい候補 */
export const OPTIONAL: { spotId: string; note: L10n }[] = [
  {
    spotId: "shukkeien",
    note: { ja: "28日のみ開園（29〜31日は例年休園）", ko: "28일만 개원 (29~31일은 매년 휴원)" },
  },
  { spotId: "hiroshima-ramen", note: { ja: "夜の〆に", ko: "밤 마무리로" } },
  { spotId: "koune", note: { ja: "居酒屋・焼肉店で", ko: "이자카야·고깃집에서" } },
  { spotId: "gansu", note: { ja: "酒の肴に", ko: "술안주로" } },
  {
    spotId: "kaki-goya",
    note: { ja: "営業日が合えば", ko: "영업일이 맞으면" },
  },
];

/** ガイドに載せる観光・グルメ（旅の範囲＝広島市内と宮島） */
export const GUIDE_SIGHTS = [
  "itsukushima",
  "atomic-bomb-dome",
  "peace-park",
  "deer",
  "peace-museum",
  "dreamination",
  "omotesando",
  "hiroshima-castle",
  "hondori",
  "miyajima-cafe",
];
export const GUIDE_TASTES = [
  "okonomiyaki",
  "grilled-oysters",
  "tsukemen",
  "izakaya",
  "shirunashi",
  "age-momiji",
  "anagomeshi",
  "momiji-manju",
];

/** 現在地からの行き方（Google マップの経路。出発地を省略すると現在地になる） */
export const directionsUrl = (destination: string, mode: "transit" | "walking" = "transit") =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=${mode}`;

export const mapsSearchUrl = (q: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

/** スポットが何日目のどの時間帯の予定に入っているか（スケジュール・ガイド・詳細で共通に使う） */
export function scheduleRefs(spotId: string) {
  const refs: { day: number; period: PeriodId; status: ItemStatus }[] = [];
  for (const d of DAYS)
    for (const p of d.periods)
      for (const it of p.items)
        if (it.spotId === spotId && !refs.some((r) => r.day === d.index + 1)) refs.push({ day: d.index + 1, period: p.id, status: it.status });
  return refs;
}

/** その日の訪問順の地点（連続する同じ地点はまとめる）。地図の番号とスケジュールの番号を一致させる */
export function dayStops(day: TripDay): string[] {
  const out: string[] = [];
  for (const p of day.periods)
    for (const it of p.items) if (it.placeId && out[out.length - 1] !== it.placeId) out.push(it.placeId);
  return out;
}
