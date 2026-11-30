import { groupLabel } from "@/data/groups";
import { QUESTIONS } from "@/data/questions";
import { SPOTS } from "@/data/spots";
import type { Rating, Spot } from "@/data/types";
import { isExtraAnswered, type Answers } from "./answers";

const RATING_JA: Record<Rating, string> = {
  must: "絶対に行きたい",
  want: "行ってみたい",
  maybe: "時間があれば",
  no: "興味なし",
};

const spotLine = (s: Spot) =>
  `- ${s.name.ja}（${groupLabel(s.group).ja}／${s.area.ja}／所要${s.duration.ja}／中心部から${s.access.ja}）`;

/**
 * 旅行計画作成用に、回答を日本語のプレーンテキストにまとめる。
 * ChatGPT や Claude Code にそのまま貼り付けて使う想定。
 */
export function buildPlanText(answers: Answers): string {
  const sights = SPOTS.filter((s) => s.group !== "food");
  const foods = SPOTS.filter((s) => s.group === "food");
  const byRating = (list: Spot[], r: Rating) => list.filter((s) => answers.ratings[s.id] === r);
  const unanswered = SPOTS.filter((s) => !answers.ratings[s.id]);

  const lines: string[] = [];
  lines.push("# 広島旅行ヒアリング結果（ふたりの広島旅行）");
  lines.push("");
  lines.push("以下のヒアリング結果をもとに、広島2泊3日のカップル旅行スケジュールを提案してください。");
  lines.push("");
  lines.push("## 旅行の基本情報");
  lines.push("- 期間：2026年12月28日〜12月30日（2泊3日）");
  lines.push("- 人数：2名（カップル）");
  lines.push("- 交通手段：新幹線（往復の時間は未確定）");
  lines.push("- 宿泊：ホテル2泊（ホテルは未確定）");
  lines.push("- 男性：広島出身／女性：韓国人で広島は初めて");
  lines.push("- 12月28日の夕食は男性の家族と食事（お好み焼きを含む）");
  lines.push("- 年末のため休館・休業や混雑に注意（例：平和記念資料館は例年12/30・31休館）");
  lines.push("");

  const section = (title: string, list: Spot[]) => {
    lines.push(`## ${title}（${list.length}件）`);
    if (list.length === 0) lines.push("- なし");
    else list.forEach((s) => lines.push(spotLine(s)));
    lines.push("");
  };

  section("観光：絶対に行きたい", byRating(sights, "must"));
  section("観光：行ってみたい", byRating(sights, "want"));
  section("観光：時間があれば", byRating(sights, "maybe"));
  section("グルメ：絶対に食べたい", byRating(foods, "must"));
  section("グルメ：食べてみたい", byRating(foods, "want"));
  section("グルメ：時間があれば", byRating(foods, "maybe"));
  section("興味なし（計画から外してよい）", byRating(SPOTS, "no"));

  lines.push("## 追加ヒアリング");
  for (const q of QUESTIONS) {
    const a = answers.extra[q.id];
    lines.push(`### ${q.title.ja}`);
    if (!isExtraAnswered(a)) {
      lines.push("- （未回答）");
    } else {
      const labels = (a!.choices ?? [])
        .map((c) => q.options?.find((o) => o.id === c)?.label.ja)
        .filter(Boolean);
      if (labels.length) lines.push(`- ${labels.join("、")}`);
      if (a!.text?.trim()) lines.push(`- 自由記述：${a!.text.trim().replace(/\n+/g, " / ")}`);
    }
  }
  lines.push("");
  lines.push(`## 未回答の候補（${unanswered.length}件）`);
  lines.push(unanswered.length ? unanswered.map((s) => s.name.ja).join("、") : "なし");
  lines.push("");
  lines.push("## 評価の凡例");
  lines.push(
    (Object.keys(RATING_JA) as Rating[]).map((r) => `${RATING_JA[r]}`).join(" > ") +
      "（未回答は興味の有無が不明）",
  );
  return lines.join("\n");
}

/** エクスポート用JSON */
export function buildExportJson(answers: Answers): string {
  return JSON.stringify(
    {
      app: "hiroshima-trip-hearing",
      exportedAt: new Date().toISOString(),
      answers,
    },
    null,
    2,
  );
}
