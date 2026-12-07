"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import type { StyleSpecification } from "maplibre-gl";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { GSI_TILE_URL, hasWebGL, STYLE_URL, tuneStyle } from "./basemap";

/**
 * 地図本体（Leaflet）。
 * - 背景：OpenFreeMap のベクタータイルを MapLibre で描き、Leaflet のレイヤーとして重ねる（basemap.ts）。
 *   WebGL が使えない・スタイルを読めないときは国土地理院の淡色地図（ラスター）
 * - ピン：番号（日程と同じ）＋短い名前。名前同士・ピンと重なるときは、選択中→主要な地点→番号順に表示し、
 *   入らないものは番号だけにする（拡大すると名前が出る）
 * - 線：訪問順を示す直線（初期状態は非表示）。実際の道順ではない
 */

export type MapStop = {
  id: string;
  lat: number;
  lon: number;
  /** ピンの文字（番号または H） */
  mark: string;
  hotel?: boolean;
  /** ピンに添える短い名前 */
  label: string;
  /** 読み上げ用の名前 */
  name: string;
  /** 主要な地点（名前を優先して表示） */
  major?: boolean;
};
export type MapLeg = { from: [number, number]; to: [number, number]; ferry?: boolean };
export type Padding = { top: number; right: number; bottom: number; left: number };
export type Basemap = "vector" | "raster";

export type LeafletMapHandle = {
  zoomIn: () => void;
  zoomOut: () => void;
  fit: () => void;
  showLocation: (lat: number, lon: number, accuracyM: number) => void;
};

type Props = {
  stops: MapStop[];
  legs: MapLeg[];
  showLegs: boolean;
  selected: string | null;
  onPin: (id: string) => void;
  onBackground: () => void;
  /** 全体表示に含める地点（省略時はすべて） */
  fitIds?: string[];
  /** 変わったときに全体表示し直す（日付・エリアの切り替え） */
  fitKey: string;
  maxFitZoom: number;
  /** 上下のバー・カードで隠れる部分 */
  padding: Padding;
  lang: "ja" | "ko";
  onBasemap?: (b: Basemap) => void;
  className?: string;
};

const PIN = 28; // ピン同士がこれより近いと少し離す（px）
const R = 13; // ピンの半径（px）
const HIT = 24; // ピンの中心からこの距離までのタップはそのピンを選ぶ（px）

const LeafletMap = forwardRef<LeafletMapHandle, Props>(function LeafletMap(
  { stops, legs, showLegs, selected, onPin, onBackground, fitIds, fitKey, maxFitZoom, padding, lang, onBasemap, className = "" },
  ref,
) {
  const box = useRef<HTMLDivElement>(null);
  const [L, setL] = useState<typeof Leaflet | null>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const pins = useRef<Leaflet.LayerGroup | null>(null);
  const lines = useRef<Leaflet.LayerGroup | null>(null);
  const here = useRef<Leaflet.LayerGroup | null>(null);
  const markers = useRef<Map<string, { mk: Leaflet.Marker; w: number }>>(new Map());
  /** 重なり回避でずらした量（タップ判定に使う） */
  const offsets = useRef<Map<string, { dx: number; dy: number }>>(new Map());
  const gl = useRef<{ getMaplibreMap: () => { setStyle: (s: StyleSpecification) => void } } | null>(null);
  const baseStyle = useRef<StyleSpecification | null>(null);
  // 最新の値をイベントから参照する
  const latest = useRef({ stops, fitIds, padding, maxFitZoom, onPin, onBackground, selected, lang, onBasemap });
  latest.current = { stops, fitIds, padding, maxFitZoom, onPin, onBackground, selected, lang, onBasemap };

  // Leaflet は window を使うので、ブラウザでだけ読み込む
  useEffect(() => {
    let alive = true;
    import("leaflet").then((mod) => alive && setL(mod.default ?? mod));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!L || !box.current || map.current) return;
    const m = L.map(box.current, {
      zoomControl: false,
      attributionControl: false,
      minZoom: 9,
      maxZoom: 18,
      zoomSnap: 0.5,
    });
    // 最初の表示位置（すぐ後で全体表示に合わせる）
    const s0 = latest.current.stops[0];
    m.setView(s0 ? [s0.lat, s0.lon] : [34.3955, 132.4596], 15, { animate: false });
    lines.current = L.layerGroup().addTo(m);
    pins.current = L.layerGroup().addTo(m);
    here.current = L.layerGroup().addTo(m);
    // ピンの少し外側（見た目の丸から約 11px）をタップしたときも、近いピンを選ぶ（当たり判定 約 48px）。
    // ピンそのものへのタップは各ピンが受けるので、ここに来るのは「ピンを外したタップ」だけ。
    // 近くに同じくらいの距離のピンが2つあるときは、誤選択を避けて何も選ばない
    m.on("click", (e: Leaflet.LeafletMouseEvent) => {
      const p = e.containerPoint;
      const ds = latest.current.stops
        .map((st) => {
          const c = m.latLngToContainerPoint([st.lat, st.lon]);
          const o = offsets.current.get(st.id);
          return { id: st.id, d: Math.hypot(c.x + (o?.dx ?? 0) - p.x, c.y + (o?.dy ?? 0) - p.y) };
        })
        .sort((a, b) => a.d - b.d);
      const [a, b] = ds;
      if (a && a.d <= HIT && !(b && b.d <= HIT && b.d - a.d < 6)) latest.current.onPin(a.id);
      else latest.current.onBackground();
    });
    m.on("zoomend", () => {
      box.current?.setAttribute("data-zoom", String(m.getZoom()));
      layout();
    });
    map.current = m;
    let alive = true;
    addBasemap(m, () => alive);
    // 地図の要素の大きさが決まってから全体表示
    requestAnimationFrame(() => {
      m.invalidateSize();
      fit(false);
      layout();
    });
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(box.current);
    return () => {
      alive = false;
      ro.disconnect();
      m.remove();
      map.current = null;
      gl.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L]);

  /** 背景地図：ベクター（OpenFreeMap）→ 使えなければ国土地理院のラスター */
  async function addBasemap(m: Leaflet.Map, alive: () => boolean) {
    if (!L) return;
    if (hasWebGL()) {
      try {
        const [style, plugin] = await Promise.all([
          fetch(STYLE_URL).then((r) => {
            if (!r.ok) throw new Error(String(r.status));
            return r.json() as Promise<StyleSpecification>;
          }),
          import("@maplibre/maplibre-gl-leaflet"),
        ]);
        if (!alive()) return;
        baseStyle.current = style;
        const layer = plugin.maplibreGL({
          style: tuneStyle(style, latest.current.lang),
          interactive: false,
          attributionControl: false,
        } as never);
        layer.addTo(m);
        gl.current = layer as unknown as typeof gl.current;
        box.current?.setAttribute("data-basemap", "vector");
        latest.current.onBasemap?.("vector");
        return;
      } catch {
        /* 下のラスターに切り替える */
      }
    }
    if (!alive()) return;
    L.tileLayer(GSI_TILE_URL, { minZoom: 5, maxZoom: 18, maxNativeZoom: 18 }).addTo(m);
    box.current?.setAttribute("data-basemap", "raster");
    latest.current.onBasemap?.("raster");
  }

  // 言語を切り替えたら地名も切り替える
  useEffect(() => {
    if (gl.current && baseStyle.current) gl.current.getMaplibreMap().setStyle(tuneStyle(baseStyle.current, lang));
  }, [lang]);

  const opts = () => {
    const p = latest.current.padding;
    return { paddingTopLeft: [p.left, p.top] as [number, number], paddingBottomRight: [p.right, p.bottom] as [number, number] };
  };

  function fit(animate = true) {
    const m = map.current;
    if (!m || !L) return;
    const ids = latest.current.fitIds;
    const pts = latest.current.stops.filter((s) => !ids || ids.includes(s.id)).map((s) => L.latLng(s.lat, s.lon));
    if (!pts.length) return;
    if (pts.length === 1) {
      m.setView(pts[0], Math.min(16, latest.current.maxFitZoom), { animate });
      return;
    }
    m.fitBounds(L.latLngBounds(pts), { ...opts(), maxZoom: latest.current.maxFitZoom, animate });
  }

  /**
   * ピンの配置：近すぎるピンを少しずらし（本来の位置には小さな点）、名前は重ならないものだけ表示する。
   * 名前は右→左の順に置ける場所を探し、選択中→主要な地点→番号順に優先する。
   */
  function layout() {
    const m = map.current;
    if (!m || !m.getSize().x) return;
    const sel = latest.current.selected;
    const W = m.getSize().x;
    const info = new Map(latest.current.stops.map((s, i) => [s.id, { s, i }]));
    const items = [...markers.current.entries()].map(([id, { mk, w }]) => {
      const p = m.latLngToContainerPoint(mk.getLatLng());
      return { id, mk, w, x: p.x, y: p.y, dx: 0, dy: 0 };
    });
    for (let iter = 0; iter < 30; iter++) {
      for (let i = 0; i < items.length; i++)
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i];
          const b = items[j];
          let vx = b.x + b.dx - (a.x + a.dx);
          let vy = b.y + b.dy - (a.y + a.dy);
          let d = Math.hypot(vx, vy);
          if (d >= PIN) continue;
          if (d < 0.01) {
            vx = 1;
            vy = -0.4;
            d = 1;
          }
          const push = (PIN - d) / 2;
          a.dx -= (vx / d) * push;
          a.dy -= (vy / d) * push;
          b.dx += (vx / d) * push;
          b.dy += (vy / d) * push;
        }
    }
    offsets.current = new Map(items.map((it) => [it.id, { dx: it.dx, dy: it.dy }]));
    type Box = { l: number; r: number; t: number; b: number };
    const hit = (a: Box, b: Box) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
    const ownBox = new Map<string, Box>(items.map((it) => [it.id, { l: it.x + it.dx - R, r: it.x + it.dx + R, t: it.y + it.dy - R, b: it.y + it.dy + R }]));
    const taken: Box[] = [...ownBox.values()];
    const rank = (id: string) => {
      const v = info.get(id);
      return (id === sel ? -1000 : 0) + (v?.s.major ? -100 : 0) + (v?.i ?? 0);
    };
    const order = [...items].sort((a, b) => rank(a.id) - rank(b.id));
    for (const it of order) {
      const el = it.mk.getElement();
      if (!el) continue;
      const cx = it.x + it.dx;
      const cy = it.y + it.dy;
      const own = ownBox.get(it.id);
      const others = taken.filter((t) => t !== own);
      const right: Box = { l: cx - R, r: cx + R + it.w, t: cy - R, b: cy + R };
      const left: Box = { l: cx - R - it.w, r: cx + R, t: cy - R, b: cy + R };
      // 右端の操作ボタンの列と画面の端には名前を置かない
      const fits = (bx: Box) => bx.l >= 4 && bx.r <= W - 60 && !others.some((o) => hit(bx, o));
      let side: "right" | "left" | null = fits(right) ? "right" : fits(left) ? "left" : null;
      if (!side && it.id === sel) side = "right"; // 選択中は必ず名前を出す
      if (side) taken.push(side === "right" ? right : left);
      el.classList.toggle("no-label", !side);
      el.classList.toggle("label-left", side === "left");
      const moved = Math.hypot(it.dx, it.dy) > 2;
      el.classList.toggle("is-moved", moved);
      const badge = el.querySelector<HTMLElement>(".pin-badge");
      if (badge) badge.style.transform = moved ? `translate(${it.dx.toFixed(1)}px, ${it.dy.toFixed(1)}px)` : "";
    }
  }

  // ピン
  useEffect(() => {
    const m = map.current;
    const g = pins.current;
    if (!L || !m || !g) return;
    g.clearLayers();
    markers.current.clear();
    const esc = (v: string) => v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    for (const s of stops) {
      const on = s.id === selected;
      const icon = L.divIcon({
        className: `map-pin${s.hotel ? " is-hotel" : ""}${on ? " is-sel" : ""}`,
        html: `<span class="pin-dot"></span><span class="pin-badge" data-testid="pin-${s.id}" data-pin="${s.id}"><span class="pin-mark">${esc(
          s.mark,
        )}</span><span class="pin-label">${esc(s.label)}</span></span>`,
        iconSize: [R * 2, R * 2],
        iconAnchor: [R, R],
      });
      const mk = L.marker([s.lat, s.lon], {
        icon,
        keyboard: true,
        title: s.name,
        alt: s.name,
        zIndexOffset: on ? 1000 : s.major ? 100 : 0,
        riseOnHover: true,
      }).addTo(g);
      mk.on("click", () => latest.current.onPin(s.id));
      const label = mk.getElement()?.querySelector<HTMLElement>(".pin-label");
      markers.current.set(s.id, { mk, w: label ? label.offsetWidth : 0 });
    }
    box.current?.classList.toggle("has-sel", !!selected);
    layout();
  }, [L, stops, selected]);

  // 訪問順の線（表示を切り替えたときだけ）
  useEffect(() => {
    const g = lines.current;
    if (!L || !g) return;
    g.clearLayers();
    if (!showLegs) return;
    for (const lg of legs) {
      L.polyline([lg.from, lg.to], {
        color: lg.ferry ? "#2e6f7d" : "#c4412f",
        weight: 2,
        opacity: lg.ferry ? 0.7 : 0.6,
        dashArray: lg.ferry ? "7 6" : "2 6",
        lineCap: "round",
        interactive: false,
        className: `order-line ${lg.ferry ? "mode-ferry" : "mode-order"}`,
      }).addTo(g);
    }
  }, [L, legs, showLegs]);

  // 日付・エリアが変わったら全体表示
  useEffect(() => {
    if (map.current) {
      fit(false);
      layout();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, L]);

  // 選んだ地点がカードやバーで隠れていたら見える位置へ
  useEffect(() => {
    const m = map.current;
    const s = stops.find((x) => x.id === selected);
    if (!m || !L || !s) return;
    m.panInside(L.latLng(s.lat, s.lon), { ...opts(), padding: [32, 32] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, L]);

  function zoomBy(d: number) {
    const m = map.current;
    if (!m || !L) return;
    const s = latest.current.stops.find((x) => x.id === latest.current.selected);
    const z = Math.max(m.getMinZoom(), Math.min(m.getMaxZoom(), m.getZoom() + d));
    if (s) m.setZoomAround(L.latLng(s.lat, s.lon), z);
    else m.setZoom(z);
  }

  useImperativeHandle(ref, () => ({
    // 選択中の地点があれば、その地点を動かさずに拡大・縮小する（ピンが画面から外れない）
    zoomIn: () => zoomBy(1),
    zoomOut: () => zoomBy(-1),
    fit: () => fit(true),
    showLocation: (lat, lon, acc) => {
      const m = map.current;
      const g = here.current;
      if (!m || !L || !g) return;
      g.clearLayers();
      L.circle([lat, lon], { radius: Math.min(acc, 300), color: "#2f6fd6", weight: 1, opacity: 0.4, fillOpacity: 0.12, interactive: false }).addTo(g);
      L.circleMarker([lat, lon], {
        radius: 7,
        color: "#fff",
        weight: 3,
        fillColor: "#2f6fd6",
        fillOpacity: 1,
        interactive: false,
        className: "here-dot",
      }).addTo(g);
      m.setView([lat, lon], Math.max(m.getZoom(), 16), { animate: true });
    },
  }));

  return <div ref={box} className={className} data-testid="leaflet-map" />;
});

export default LeafletMap;
