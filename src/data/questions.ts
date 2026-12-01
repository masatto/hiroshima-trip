import type { Question } from "./types";

/** 追加ヒアリングの質問。順番どおりに表示される。 */
export const QUESTIONS: Question[] = [
  {
    id: "lookingForward",
    type: "multi",
    withNote: true,
    title: { ja: "旅行で一番楽しみにしていることは？", ko: "이번 여행에서 제일 기대되는 건 뭐야?" },
    hint: { ja: "いくつでも選んでOK", ko: "여러 개 골라도 돼" },
    options: [
      { id: "food", label: { ja: "グルメ", ko: "맛있는 음식" } },
      { id: "sightseeing", label: { ja: "有名な観光地", ko: "유명한 관광지" } },
      { id: "photos", label: { ja: "写真を撮ること", ko: "예쁜 사진 찍기" } },
      { id: "cafe", label: { ja: "カフェ巡り", ko: "카페 투어" } },
      { id: "shopping", label: { ja: "ショッピング・お土産", ko: "쇼핑·기념품" } },
      { id: "night", label: { ja: "夜景・イルミネーション", ko: "야경·일루미네이션" } },
      { id: "nature", label: { ja: "海や自然", ko: "바다랑 자연" } },
      { id: "history", label: { ja: "歴史・平和学習", ko: "역사·평화 공부" } },
      { id: "family", label: { ja: "彼の家族に会うこと", ko: "남자친구 가족 만나기" } },
      { id: "relax", label: { ja: "ふたりでのんびり", ko: "둘이서 여유롭게 보내기" } },
    ],
  },
  {
    id: "pace",
    type: "single",
    title: { ja: "観光と休憩のバランスは？", ko: "관광이랑 휴식, 어느 쪽이 좋아?" },
    options: [
      { id: "packed", label: { ja: "観光をたくさん詰め込みたい", ko: "최대한 많이 돌아보고 싶어" } },
      { id: "moreSights", label: { ja: "観光多め、たまに休憩", ko: "관광 위주로, 가끔 쉬면서" } },
      { id: "balanced", label: { ja: "半分ずつがいい", ko: "반반이 좋아" } },
      { id: "moreRest", label: { ja: "休憩多め、カフェでゆっくり", ko: "쉬는 시간 많이, 카페에서 여유롭게" } },
      { id: "relaxed", label: { ja: "のんびり少しだけ観光", ko: "느긋하게 조금만 관광" } },
    ],
  },
  {
    id: "morning",
    type: "single",
    title: { ja: "朝は何時ごろから動ける？", ko: "아침 몇 시쯤부터 움직일 수 있어?" },
    options: [
      { id: "early", label: { ja: "7時台からでもOK", ko: "7시대부터도 괜찮아" } },
      { id: "normal", label: { ja: "8〜9時ごろならOK", ko: "8~9시쯤이면 괜찮아" } },
      { id: "late", label: { ja: "10時以降がいい", ko: "10시 이후가 좋아" } },
      { id: "depends", label: { ja: "予定に合わせて頑張る", ko: "일정에 맞춰서 힘내 볼게" } },
    ],
  },
  {
    id: "boat",
    type: "single",
    withNote: true,
    title: { ja: "フェリーなど船での移動は好き？", ko: "페리 같은 배 타는 건 좋아해?" },
    hint: { ja: "宮島・江田島へは船で渡ります", ko: "미야지마랑 에타지마는 배를 타고 가" },
    options: [
      { id: "love", label: { ja: "大好き！", ko: "완전 좋아!" } },
      { id: "like", label: { ja: "好き", ko: "좋아" } },
      { id: "ok", label: { ja: "ふつう", ko: "보통이야" } },
      { id: "seasick", label: { ja: "船酔いが少し心配", ko: "뱃멀미가 조금 걱정돼" } },
      { id: "dislike", label: { ja: "できれば避けたい", ko: "웬만하면 피하고 싶어" } },
    ],
  },
  {
    id: "walking",
    type: "single",
    title: { ja: "たくさん歩く観光でも大丈夫？", ko: "많이 걷는 일정도 괜찮아?" },
    options: [
      { id: "lots", label: { ja: "たくさん歩いても平気", ko: "많이 걸어도 괜찮아" } },
      { id: "moderate", label: { ja: "ほどほどならOK", ko: "적당히면 괜찮아" } },
      { id: "less", label: { ja: "できれば少なめがいい", ko: "되도록 적게 걷고 싶어" } },
      { id: "noHills", label: { ja: "坂道や階段は避けたい", ko: "언덕길이나 계단은 피하고 싶어" } },
    ],
  },
  {
    id: "cantEat",
    type: "multi",
    withNote: true,
    title: { ja: "食べられないもの・苦手なものは？", ko: "못 먹거나 싫어하는 음식이 있어?" },
    hint: { ja: "アレルギーがあれば補足欄に書いてね", ko: "알레르기가 있으면 아래 칸에 꼭 적어 줘" },
    options: [
      { id: "none", label: { ja: "特になし", ko: "딱히 없어" } },
      { id: "raw", label: { ja: "生もの（刺身など）", ko: "날것 (회 등)" } },
      { id: "oyster", label: { ja: "牡蠣", ko: "굴" } },
      { id: "seafood", label: { ja: "魚介類全般", ko: "해산물 전반" } },
      { id: "spicy", label: { ja: "辛いもの", ko: "매운 음식" } },
      { id: "sweet", label: { ja: "甘いもの", ko: "단 음식" } },
      { id: "alcohol", label: { ja: "お酒", ko: "술" } },
    ],
  },
  {
    id: "wantToEat",
    type: "text",
    title: { ja: "ほかに食べたい料理はある？", ko: "그 밖에 먹고 싶은 음식이 있어?" },
    hint: { ja: "広島の料理じゃなくてもOK", ko: "히로시마 음식이 아니어도 괜찮아" },
  },
  {
    id: "shops",
    type: "text",
    title: { ja: "行きたいカフェやお店はある？", ko: "가고 싶은 카페나 가게가 있어?" },
    hint: { ja: "SNSで見たお店の名前やURLでもOK", ko: "SNS에서 본 가게 이름이나 링크도 좋아" },
  },
  {
    id: "other",
    type: "text",
    title: { ja: "その他の希望", ko: "그 밖의 바람" },
    hint: {
      ja: "やってみたいこと、予算、ホテルの希望、お土産など何でも",
      ko: "해 보고 싶은 것, 예산, 호텔, 기념품 등 뭐든지 좋아",
    },
  },
];
