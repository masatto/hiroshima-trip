// 気象庁「潮位表」テキストデータ版から、旅行日の行を取り出して表示する。
// 使い方: node scripts/update-tide.mjs   → 出力された行を src/data/tide.ts の RAW に貼り付ける
// 出典: https://www.data.jma.go.jp/kaiyou/db/tide/suisan/readme.html （フォーマット）
const STATION = "Q8"; // 広島
const DATES = ["2026-12-28", "2026-12-29", "2026-12-30"];
const year = DATES[0].slice(0, 4);
const url = `https://www.data.jma.go.jp/kaiyou/data/db/tide/suisan/txt/${year}/${STATION}.txt`;

const res = await fetch(url);
if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
const lines = (await res.text()).split("\n");
for (const d of DATES) {
  const yymmdd = d.slice(2).replaceAll("-", "");
  const line = lines.find((l) => l.slice(72, 78).replace(/ /g, "0") === yymmdd && l.slice(78, 80) === STATION);
  console.log(`  "${d}": ${line ? JSON.stringify(line) : "null, // 見つかりません"},`);
}
console.log(`\n取得元: ${url}\n取得日: ${new Date().toISOString().slice(0, 10)}`);
