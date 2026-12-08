import { safeUrl, validLat, validLon } from "./validate";

/**
 * Google マップの共有 URL から座標・名前を読む（API キーなし・通信なし）。
 * - URL に座標が書かれている形式だけ読む（@緯度,経度 / !3d緯度!4d経度 / ?q=緯度,経度 など）
 * - 短縮 URL（maps.app.goo.gl）は展開に通信が必要で、ブラウザの制限（CORS）で読めないため「short」を返す
 * - スクレイピングや非公式 API は使わない
 */
export type MapsParse =
  | { kind: "bad" }
  | { kind: "short"; url: string }
  | { kind: "ok"; url: string; lat?: number; lon?: number; name?: string };

const num = (s: string) => (/^-?\d{1,3}(\.\d+)?$/.test(s) ? Number(s) : NaN);
const pair = (a: string, b: string) => {
  const lat = num(a.trim());
  const lon = num(b.trim());
  return validLat(lat) && validLon(lon) && !(lat === 0 && lon === 0) ? { lat, lon } : null;
};

export function parseMapsUrl(input: string): MapsParse {
  const url = safeUrl(input.trim(), "maps");
  if (!url) return { kind: "bad" };
  const u = new URL(url);
  if (u.hostname === "maps.app.goo.gl" || u.hostname === "goo.gl") return { kind: "short", url };
  let coords: { lat: number; lon: number } | null = null;
  const path = decodeURIComponent(u.pathname);
  // !3d34.39!4d132.45（場所のページ。@ より正確な店の位置）
  const d = path.match(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/) ?? url.match(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  if (d) coords = pair(d[1], d[2]);
  // @34.39,132.45,17z（地図の中心）
  if (!coords) {
    const at = path.match(/@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/);
    if (at) coords = pair(at[1], at[2]);
  }
  // ?q=34.39,132.45 / ?query= / ?ll= / ?destination= / ?center=
  if (!coords)
    for (const k of ["q", "query", "ll", "destination", "center", "daddr"]) {
      const v = u.searchParams.get(k);
      const m = v?.match(/^\s*(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
      if (m) {
        coords = pair(m[1], m[2]);
        if (coords) break;
      }
    }
  // 名前：/maps/place/名前/ または ?q=名前（座標でないもの）
  let name: string | undefined;
  const place = path.match(/\/maps\/place\/([^/]+)/);
  if (place) name = place[1].replace(/\+/g, " ");
  else {
    const q = u.searchParams.get("q") ?? u.searchParams.get("query");
    if (q && !/^\s*-?\d{1,3}(\.\d+)?\s*,/.test(q)) name = q;
  }
  name = name?.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80) || undefined;
  return { kind: "ok", url, ...(coords ?? {}), ...(name ? { name } : {}) };
}
