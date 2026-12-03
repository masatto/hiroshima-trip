import type { L10n } from "./types";

/**
 * 旅行の基本情報と3日間のストーリー。
 * - status: fixed（確定）/ plan（予定）/ free（その日の気分で）
 * - 時刻は確定しているものだけ書く（新幹線の時刻などは未定のまま）
 */

export type ItemStatus = "fixed" | "plan" | "free";
export type PeriodId = "morning" | "noon" | "afternoon" | "evening" | "night";
export type Tone = "home" | "memorial" | "sea" | "night" | "linger";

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
};

export type TripPeriod = {
  id: PeriodId;
  tone: Tone;
  /** 時間帯の扉に使う写真（spots の id） */
  photo?: string;
  items: TripItem[];
  /** 時間帯の前に置く静かな一文（平和記念公園など） */
  interlude?: L10n;
};

export type RouteSegment = { from: string; to: string; mode: "walk" | "tram" | "train" | "ferry" };

export type TripDay = {
  index: number;
  date: string;
  weekday: L10n;
  theme: L10n;
  lead: L10n;
  cover: string;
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

export const DAYS: TripDay[] = [
  {
    index: 0,
    date: "2026-12-28",
    weekday: { ja: "月", ko: "월" },
    theme: { ja: "僕の故郷へ。", ko: "내 고향으로." },
    lead: {
      ja: "大阪から西へ。窓の外に瀬戸内の光が見えてきたら、もうすぐ広島。",
      ko: "오사카에서 서쪽으로. 창밖으로 세토 내해의 빛이 보이기 시작하면, 히로시마가 가까워진 거야.",
    },
    cover: "atomic-bomb-dome",
    periods: [
      {
        id: "morning",
        tone: "home",
        items: [
          {
            id: "d1-shinkansen",
            status: "fixed",
            title: { ja: "新幹線で大阪から広島へ", ko: "신칸센으로 오사카에서 히로시마로" },
            note: { ja: "時刻はまだ未定", ko: "시간은 아직 미정" },
            placeId: "station",
          },
          {
            id: "d1-luggage",
            status: "plan",
            title: { ja: "ホテルに荷物を預ける", ko: "호텔에 짐 맡기기" },
            note: { ja: "チェックイン前の預かりは要確認", ko: "체크인 전 보관 가능 여부는 확인 필요" },
            placeId: "hotel",
          },
        ],
      },
      {
        id: "noon",
        tone: "home",
        photo: "tsukemen",
        items: [
          {
            id: "d1-tsukemen",
            status: "plan",
            title: { ja: "広島つけ麺", ko: "히로시마 츠케멘" },
            note: { ja: "辛さは自分で選べる。お店はその場で", ko: "맵기는 고를 수 있어. 가게는 그때 정하자" },
            spotId: "tsukemen",
          },
        ],
      },
      {
        id: "afternoon",
        tone: "memorial",
        photo: "peace-park",
        interlude: {
          ja: "1945年8月6日。この街で起きたことを、ふたりで静かに心に刻む時間。",
          ko: "1945년 8월 6일. 이 도시에서 일어난 일을, 둘이서 조용히 마음에 새기는 시간.",
        },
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
              ja: "12/30・31は休館なので、見学はこの日に。閉館時刻は要確認",
              ko: "12/30·31은 휴관이라 관람은 이날에. 폐관 시간은 확인 필요",
            },
            spotId: "peace-museum",
            placeId: "museum",
          },
          {
            id: "d1-cafe",
            status: "free",
            title: { ja: "カフェでひと休み", ko: "카페에서 잠깐 쉬기" },
            note: { ja: "見学のあとは、温かい飲み物でゆっくり", ko: "관람 후엔 따뜻한 음료로 천천히" },
          },
        ],
      },
      {
        id: "evening",
        tone: "home",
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
            title: { ja: "休憩・自由時間", ko: "휴식·자유 시간" },
          },
        ],
      },
      {
        id: "night",
        tone: "home",
        photo: "okonomiyaki",
        items: [
          {
            id: "d1-family",
            status: "fixed",
            title: { ja: "家族との夕食", ko: "가족과 저녁 식사" },
            note: { ja: "広島お好み焼きも", ko: "히로시마 오코노미야키도 함께" },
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
    theme: { ja: "海を渡って。", ko: "바다를 건너." },
    lead: {
      ja: "電車で宮島口へ、そこからフェリーで約10分。海の上で、朱色の鳥居が待っている。",
      ko: "전철로 미야지마구치까지, 거기서 페리로 약 10분. 바다 위에서 주홍빛 도리이가 기다리고 있어.",
    },
    cover: "itsukushima",
    periods: [
      {
        id: "morning",
        tone: "sea",
        photo: "itsukushima",
        items: [
          {
            id: "d2-to-miyajimaguchi",
            status: "plan",
            title: { ja: "宮島口へ", ko: "미야지마구치로" },
            note: { ja: "広島駅からJRで約25〜30分", ko: "히로시마역에서 JR로 약 25~30분" },
            placeId: "miyajimaguchi",
          },
          {
            id: "d2-ferry",
            status: "plan",
            title: { ja: "フェリーで瀬戸内海を渡る", ko: "페리로 세토 내해 건너기" },
            note: { ja: "約10分の船旅。デッキから鳥居が見えてくる", ko: "약 10분의 뱃길. 갑판에서 도리이가 보이기 시작해" },
            placeId: "miyajima-pier",
          },
          {
            id: "d2-shrine",
            status: "plan",
            title: { ja: "厳島神社・大鳥居", ko: "이쓰쿠시마 신사·오토리이" },
            note: { ja: "潮の満ち引きで景色が変わる。潮見表は当日チェック", ko: "물때에 따라 풍경이 달라져. 조석표는 당일에 확인" },
            spotId: "itsukushima",
            placeId: "itsukushima",
          },
          {
            id: "d2-deer",
            status: "free",
            title: { ja: "鹿と写真を撮る", ko: "사슴이랑 사진 찍기" },
            spotId: "deer",
            placeId: "deer",
          },
        ],
      },
      {
        id: "afternoon",
        tone: "sea",
        photo: "grilled-oysters",
        items: [
          {
            id: "d2-oysters",
            status: "plan",
            title: { ja: "焼き牡蠣・宮島グルメ", ko: "구운 굴·미야지마 먹거리" },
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
            title: { ja: "カフェで休憩", ko: "카페에서 휴식" },
            spotId: "miyajima-cafe",
            placeId: "machiya",
          },
          {
            id: "d2-return",
            status: "plan",
            title: { ja: "広島市内へ戻る", ko: "히로시마 시내로 돌아가기" },
            placeId: "miyajima-pier",
          },
        ],
      },
      {
        id: "evening",
        tone: "night",
        items: [
          {
            id: "d2-rest",
            status: "free",
            title: { ja: "ホテルでひと休み", ko: "호텔에서 잠깐 휴식" },
            placeId: "hotel",
          },
        ],
      },
      {
        id: "night",
        tone: "night",
        photo: "dreamination",
        items: [
          {
            id: "d2-izakaya",
            status: "plan",
            title: { ja: "広島の居酒屋", ko: "히로시마 이자카야" },
            note: { ja: "お店は当日の気分で。年末は予約が安心", ko: "가게는 그날 기분대로. 연말이라 예약하면 안심" },
            spotId: "izakaya",
            placeId: "nagarekawa",
          },
          {
            id: "d2-sake",
            status: "free",
            title: { ja: "地酒と郷土料理", ko: "지역 사케와 향토 요리" },
            note: { ja: "牡蠣、小イワシ、がんす…お酒に合う広島の味", ko: "굴, 작은 정어리, 간스… 술이랑 잘 어울리는 히로시마의 맛" },
            spotId: "izakaya",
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
    theme: { ja: "もう少し、この街で。", ko: "조금 더, 이 도시에서." },
    lead: {
      ja: "最終日は、ゆっくり起きて街を歩く日。帰りの新幹線まで、好きなだけ寄り道しよう。",
      ko: "마지막 날은 느긋하게 일어나 시내를 걷는 날. 돌아가는 신칸센 전까지 마음껏 들렀다 가자.",
    },
    cover: "hondori",
    periods: [
      {
        id: "morning",
        tone: "linger",
        photo: "hiroshima-castle",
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
            title: { ja: "広島城を外から眺める", ko: "히로시마성 바깥에서 바라보기" },
            note: {
              ja: "天守は2026年3月に閉城。お堀越しの姿を",
              ko: "천수각은 2026년 3월에 문을 닫았어. 해자 너머로 보는 모습을",
            },
            spotId: "hiroshima-castle",
            placeId: "castle",
          },
        ],
      },
      {
        id: "afternoon",
        tone: "linger",
        photo: "shirunashi",
        items: [
          {
            id: "d3-hondori",
            status: "plan",
            title: { ja: "本通・紙屋町を街歩き", ko: "혼도리·가미야초 거리 산책" },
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
            title: { ja: "カフェで休憩", ko: "카페에서 휴식" },
          },
          {
            id: "d3-memories",
            status: "free",
            title: { ja: "思い出の場所・自由散策", ko: "추억의 장소·자유 산책" },
            note: {
              ja: "僕が育った街を、少しだけ案内させて",
              ko: "내가 자란 동네를 조금만 안내할게",
            },
          },
        ],
      },
      {
        id: "evening",
        tone: "linger",
        photo: "momiji-manju",
        items: [
          {
            id: "d3-station",
            status: "plan",
            title: { ja: "広島駅・ミナモア", ko: "히로시마역·미나모아" },
            spotId: "hiroshima-station",
            placeId: "station",
          },
          {
            id: "d3-souvenir",
            status: "plan",
            title: { ja: "お土産を選ぶ", ko: "기념품 고르기" },
            note: { ja: "もみじ饅頭はここで", ko: "모미지만주는 여기서" },
            spotId: "momiji-manju",
            placeId: "station",
          },
          {
            id: "d3-shinkansen",
            status: "fixed",
            title: { ja: "新幹線で大阪へ", ko: "신칸센으로 오사카로" },
            note: { ja: "時刻はまだ未定", ko: "시간은 아직 미정" },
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
    note: { ja: "行けるのは28日だけ（29〜31日は例年休園）", ko: "갈 수 있는 건 28일뿐 (29~31일은 매년 휴원)" },
  },
  { spotId: "hiroshima-ramen", note: { ja: "夜の〆に", ko: "밤의 마무리로" } },
  { spotId: "koune", note: { ja: "居酒屋や焼肉で見つけたら", ko: "이자카야나 고깃집에서 보이면" } },
  { spotId: "gansu", note: { ja: "お酒のおともに", ko: "술안주로" } },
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
  "hiroshima-station",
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
