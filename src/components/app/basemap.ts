import type { StyleSpecification } from "maplibre-gl";

/**
 * 背景地図：OpenFreeMap（OpenStreetMap のデータ、OpenMapTiles 形式のベクタータイル）。
 * - APIキー・登録・費用なし、表示回数の制限なし（https://openfreemap.org/）。出典の表示が必要
 * - スタイル「liberty」を読み込み、観光用に情報を減らして色を調整する（海＝水色、緑地＝薄緑、道路＝白、建物＝薄いグレー、文字は控えめ）
 * - 地名は日本語（name:ja）／韓国語（name:ko、なければ日本語）で表示
 * - タイルは Service Worker で保存しない（オフラインでは概略図に切り替える）
 *
 * WebGL が使えない・スタイルを読めないときは、国土地理院の淡色地図（ラスター）に切り替える。
 */
export const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

export const ATTRIBUTION = {
  ofm: { label: "OpenFreeMap", href: "https://openfreemap.org/" },
  omt: { label: "© OpenMapTiles", href: "https://www.openmaptiles.org/" },
  osm: { label: "© OpenStreetMap", href: "https://www.openstreetmap.org/copyright" },
  gsi: { href: "https://maps.gsi.go.jp/development/ichiran.html" },
};

/** 予備：国土地理院 淡色地図（出典の明示のみで申請不要） */
export const GSI_TILE_URL = "https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png";

/** 消すレイヤー（店舗・施設のアイコン、道路番号、一方通行、境界線、3D建物など） */
const DROP =
  /^(natural_earth|poi_|highway-shield|road_shield|road_one_way|airport|label_country|label_state|boundary|building-3d|highway-name-path|highway-name-minor|aeroway|road_area_pattern|landuse_(pitch|track|hospital|school|cemetery))|_hatching$/;

const C = {
  land: "#f3f0e9",
  water: "#b3d8ee",
  green: "#d5eac2",
  wood: "#cfe6bb",
  sand: "#f1ead2",
  building: "#e6e2dc",
  buildingLine: "#dad5cd",
  road: "#ffffff",
  casing: "#e2ddd4",
  rail: "#cdc8c0",
  place: "#625d56",
  label: "#8d877e",
  waterLabel: "#5f87a3",
};

export function tuneStyle(base: StyleSpecification, lang: "ja" | "ko"): StyleSpecification {
  const style: StyleSpecification = JSON.parse(JSON.stringify(base));
  const name =
    lang === "ko"
      ? ["coalesce", ["get", "name:ko"], ["get", "name:ja"], ["get", "name"]]
      : ["coalesce", ["get", "name:ja"], ["get", "name"]];
  style.layers = style.layers.filter((l) => !DROP.test(l.id));
  for (const l of style.layers) {
    const id = l.id;
    // 型ごとに paint / layout を書き換える（存在しないプロパティは書かない）
    const paint = ((l as { paint?: Record<string, unknown> }).paint ??= {});
    const layout = ((l as { layout?: Record<string, unknown> }).layout ??= {});
    const src = "source-layer" in l ? l["source-layer"] : undefined;
    if (l.type === "background") paint["background-color"] = C.land;
    else if (l.type === "fill") {
      if (id === "water") paint["fill-color"] = C.water;
      else if (id === "park" || id === "landcover_grass") paint["fill-color"] = C.green;
      else if (id === "landcover_wood") {
        paint["fill-color"] = C.wood;
        paint["fill-opacity"] = 0.85;
      } else if (id === "landcover_sand") paint["fill-color"] = C.sand;
      else if (id === "landuse_residential") paint["fill-color"] = "rgba(0,0,0,0)";
      else if (id === "building") {
        paint["fill-color"] = C.building;
        paint["fill-outline-color"] = C.buildingLine;
      }
    } else if (l.type === "line") {
      if (src === "waterway") paint["line-color"] = C.water;
      else if (id === "park_outline") paint["line-opacity"] = 0;
      else if (src === "transportation") paint["line-color"] = /rail/.test(id) ? C.rail : /casing/.test(id) ? C.casing : C.road;
    } else if (l.type === "symbol") {
      if (layout["text-field"]) layout["text-field"] = name;
      paint["text-color"] = /water/.test(id) ? C.waterLabel : id.startsWith("label_") ? C.place : C.label;
      paint["text-halo-color"] = "rgba(255,255,255,0.9)";
      paint["text-halo-width"] = 1.2;
      if (id.startsWith("highway-name")) paint["text-opacity"] = 0.8;
    }
  }
  return style;
}

/** WebGL が使えるか（使えないときは国土地理院のラスタータイルにする） */
export function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
