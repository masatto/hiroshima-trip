import type { L10n } from "./types";
import type { Category, ItemState, PeriodId, PrivateRef } from "@/lib/plan/types";

export type { PeriodId } from "@/lib/plan/types";

/**
 * 旅行の基本情報と、3日間の**初期計画のひな形**。
 *
 * 画面はこのひな形を直接使わない。端末の保存データ（なければこのひな形から作った初期計画）を
 * ストア（src/lib/plan/store.ts）が持ち、日程・地図・LIVE・ホームはそこから作った TripDay を使う。
 *
 * - status: fixed（確定）/ plan（予定）/ free（その日の気分で）
 * - 時刻は確定しているものだけ書く（start / end。"HH:MM"）
 * - ホテル名・住所・座標・新幹線の発着時刻は公開しない（端末内の非公開情報 src/lib/plan/private.ts）
 */

export type ItemStatus = "fixed" | "plan" | "free";

/** ひな形の予定 */
export type TemplateItem = {
  id: string;
  status: ItemStatus;
  title: L10n;
  note?: L10n;
  start?: string;
  end?: string;
  /** 写真・詳細表示に使う候補ID */
  spotId?: string;
  /** 地図の地点ID */
  placeId?: string;
  /** 押したときに開く道具（フェリー時刻など） */
  tool?: "ferry-to-island" | "ferry-to-mainland";
  category?: Category;
  /** 確定予定は初期状態でロック（省略時は status が fixed なら true） */
  locked?: boolean;
  privateRef?: PrivateRef;
};

/** 画面に渡す予定（保存データから作る） */
export type TripItem = {
  id: string;
  status: ItemStatus;
  title: L10n;
  note?: L10n;
  /** 表示用の時刻（start / end と非公開情報から作る） */
  time?: L10n;
  start?: string;
  end?: string;
  spotId?: string;
  placeId?: string;
  tool?: "ferry-to-island" | "ferry-to-mainland";
  state: ItemState;
  locked: boolean;
  category: Category;
  privateRef?: PrivateRef;
  /** 利用者が追加・変更した予定（初期計画と違う） */
  edited?: boolean;
};

export type TripPeriod = {
  id: PeriodId;
  items: TripItem[];
};

export type RouteSegment = { from: string; to: string; mode: "walk" | "tram" | "train" | "ferry" };

export type DayMeta = {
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
};

export type TripDay = DayMeta & {
  periods: TripPeriod[];
  /** 訪問順の線（日程の順序から作る） */
  route: RouteSegment[];
};

type TemplateDay = DayMeta & { periods: { id: PeriodId; items: TemplateItem[] }[] };

/** 新幹線の区間（時刻は非公開情報） */
export const TRAIN_ROUTES = {
  go: { date: "2026-12-28", from: { ja: "新大阪", ko: "신오사카" }, to: { ja: "広島", ko: "히로시마" } },
  back: { date: "2026-12-30", from: { ja: "広島", ko: "히로시마" }, to: { ja: "新大阪", ko: "신오사카" } },
};
/** "新大阪発 → 広島着" */
export const trainRoute = (tr: (typeof TRAIN_ROUTES)["go"]): L10n => ({
  ja: `${tr.from.ja}発 → ${tr.to.ja}着`,
  ko: `${tr.from.ko} 출발 → ${tr.to.ko} 도착`,
});

export const TEMPLATE_DAYS: TemplateDay[] = [
  {
    index: 0,
    date: "2026-12-28",
    weekday: { ja: "月", ko: "월" },
    title: { ja: "広島市内・平和記念公園", ko: "히로시마 시내·평화기념공원" },
    cover: "hiroshima-river",
    area: "city",
    exploreArea: "hacchobori",
    periods: [
      {
        id: "morning",
        items: [
          {
            id: "d1-shinkansen",
            status: "fixed",
            title: { ja: "新幹線で広島へ", ko: "신칸센으로 히로시마로" },
            note: trainRoute(TRAIN_ROUTES.go),
            placeId: "station",
            category: "transit",
            privateRef: "train-go",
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
            start: "15:00",
            placeId: "hotel",
            category: "stay",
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
            note: { ja: "点灯 17:30〜22:30", ko: "점등 17:30~22:30" },
            spotId: "dreamination",
            placeId: "dreamination",
          },
        ],
      },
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
            end: "11:00",
            placeId: "hotel",
            category: "stay",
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
            note: trainRoute(TRAIN_ROUTES.back),
            placeId: "station",
            category: "transit",
            privateRef: "train-back",
          },
        ],
      },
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
