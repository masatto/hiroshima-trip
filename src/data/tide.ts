import type { L10n } from "./types";

/**
 * 潮汐（潮位）の予測データ — 気象庁「潮位表」
 *
 * - 種類: 天文潮位の「予測値」（実測値ではない。気圧や風による変化は含まない）
 * - 地点: 広島（地点記号 Q8）。宮島（厳島）には潮位表の掲載地点がないため、最寄りの掲載地点の値を使う
 * - 単位: cm（潮位表基準面からの高さ）
 * - 基準面: 潮位表基準面 = 平均海面（MSL）の 200.0 cm 下（標高 −191.2 cm）※気象庁 潮位表掲載地点一覧表
 * - 取得: 2026-12-03 に下記テキストデータ版から、該当日の行をそのまま転記
 * - 更新方法: `node scripts/update-tide.mjs` で該当行を取得し、RAW を置き換える
 */
export const TIDE_SOURCE = {
  publisher: { ja: "気象庁 潮位表", ko: "일본 기상청 조위표" } as L10n,
  pageUrl: "https://www.data.jma.go.jp/kaiyou/db/tide/suisan/suisan.php?stn=Q8",
  textUrl: "https://www.data.jma.go.jp/kaiyou/data/db/tide/suisan/txt/2026/Q8.txt",
  formatUrl: "https://www.data.jma.go.jp/kaiyou/db/tide/suisan/readme.html",
  retrieved: "2026-12-03",
  kind: "prediction" as const,
  station: {
    code: "Q8",
    name: { ja: "広島", ko: "히로시마" } as L10n,
    lat: 34 + 21 / 60,
    lon: 132 + 28 / 60,
  },
  /** 潮位表基準面が平均海面の何 cm 下か */
  datumBelowMslCm: 200.0,
  unit: "cm",
};

/** 気象庁テキストデータ版の行（136文字固定長）。転記したまま変更しない */
const RAW: Record<string, string> = {
  "2026-12-28": "305283224157 97 41  2  7 60134204269323343320273223171121 97117163209248261228Q8 0 0305125734499999999999999 625 -219 3 9799999999999999",
  "2026-12-29": "281292265212156103 56 29 44 98163223278318324295250202153110 97120161202261229Q8 050292133932799999999999999 710 281950 9699999999999999",
  "2026-12-30": "238267274249207162118 80 65 86133186236279305300270229184138105 98119153261230Q8 143275142230799999999999999 756 652042 9799999999999999",
};

export type TideEvent = { kind: "high" | "low"; min: number; cm: number };
export type TideDay = { date: string; station: string; hourly: number[]; events: TideEvent[] };

/**
 * 気象庁 潮位表テキストの1行を読む。
 * 1〜72桁: 毎時潮位（3桁×24）、73〜78: 年月日、79〜80: 地点記号、
 * 81〜108: 満潮（時刻4桁＋潮位3桁）×4、109〜136: 干潮 ×4。該当なしは 9999 / 999。
 */
export function parseJmaLine(line: string): TideDay {
  if (line.length < 136) throw new Error("JMA tide line must be 136 chars");
  const num = (s: string) => Number(s.trim());
  const hourly = Array.from({ length: 24 }, (_, i) => num(line.slice(i * 3, i * 3 + 3)));
  const yymmdd = line.slice(72, 78).replace(/ /g, "0");
  const date = `20${yymmdd.slice(0, 2)}-${yymmdd.slice(2, 4)}-${yymmdd.slice(4, 6)}`;
  const station = line.slice(78, 80);
  const events: TideEvent[] = [];
  const read = (start: number, kind: TideEvent["kind"]) => {
    for (let k = 0; k < 4; k++) {
      const s = line.slice(start + k * 7, start + k * 7 + 7);
      const hhmm = s.slice(0, 4);
      if (hhmm === "9999") continue;
      const hm = hhmm.replace(/ /g, "0");
      events.push({ kind, min: Number(hm.slice(0, 2)) * 60 + Number(hm.slice(2)), cm: num(s.slice(4)) });
    }
  };
  read(80, "high");
  read(108, "low");
  events.sort((a, b) => a.min - b.min);
  return { date, station, hourly, events };
}

export const TIDE_DAYS: Record<string, TideDay> = Object.fromEntries(
  Object.entries(RAW).map(([d, line]) => [d, parseJmaLine(line)]),
);

/** 潮位ビジュアライザーの対象日（宮島の日） */
export const TIDE_DATE = "2026-12-29";

/**
 * 0〜1440分の曲線用の点：毎時の予測値＋満潮・干潮の予測値（＋翌日0時）。
 * 点と点の間は単調な3次補間（Fritsch–Carlson）で求める ＝ 補間値は「推定」。
 */
export function tideCurve(date = TIDE_DATE) {
  const d = TIDE_DAYS[date];
  const next = TIDE_DAYS[nextDate(date)];
  const pts: { min: number; cm: number; exact: boolean }[] = d.hourly.map((cm, h) => ({ min: h * 60, cm, exact: true }));
  for (const e of d.events) if (e.min % 60 !== 0) pts.push({ min: e.min, cm: e.cm, exact: true });
  if (next) pts.push({ min: 1440, cm: next.hourly[0], exact: true });
  pts.sort((a, b) => a.min - b.min);
  return pts;
}

function nextDate(date: string) {
  const t = new Date(`${date}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}

/** 単調3次補間で minute の潮位（cm）を推定する */
export function tideAt(minute: number, pts = tideCurve()): number {
  const n = pts.length;
  const x = pts.map((p) => p.min);
  const y = pts.map((p) => p.cm);
  if (minute <= x[0]) return y[0];
  if (minute >= x[n - 1]) return y[n - 1];
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(x[i + 1] - x[i]);
    m.push((y[i + 1] - y[i]) / dx[i]);
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  t.push(m[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
      continue;
    }
    const a = t[i] / m[i];
    const b = t[i + 1] / m[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      t[i] = k * a * m[i];
      t[i + 1] = k * b * m[i];
    }
  }
  let i = 0;
  while (minute > x[i + 1]) i++;
  const h = dx[i];
  const u = (minute - x[i]) / h;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
  const h10 = u ** 3 - 2 * u ** 2 + u;
  const h01 = -2 * u ** 3 + 3 * u ** 2;
  const h11 = u ** 3 - u ** 2;
  return h00 * y[i] + h10 * h * t[i] + h01 * y[i + 1] + h11 * h * t[i + 1];
}

/** 予測値そのもの（毎時ちょうど・満干潮時刻）かどうか */
export function isExactPoint(minute: number, date = TIDE_DATE) {
  return tideCurve(date).some((p) => p.min === minute);
}
