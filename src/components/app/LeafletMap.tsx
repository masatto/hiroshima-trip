"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

/**
 * 地図本体（Leaflet ＋ 国土地理院「淡色地図」タイル）
 *
 * - タイル: https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png（ズーム5〜18、日本全国）
 *   国土地理院「地理院タイル一覧」：ウェブサイト上でリアルタイムに読み込んで利用する場合は
 *   出典の明示のみで申請不要。出典は「国土地理院」等と記載し、地理院タイル一覧ページへリンクする。
 * - APIキー・登録・費用なし。タイルは Service Worker で保存しない（オフラインでは簡易地図に切り替える）
 * - 線は「訪問順」を示す直線（実際の道順ではない）。道順は Google マップの経路検索で確認する
 */

export const TILE_URL = "https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png";
export const TILE_SOURCE_URL = "https://maps.gsi.go.jp/development/ichiran.html";

export type MapStop = {
  id: string;
  lat: number;
  lon: number;
  /** ピンに出す文字（番号または H） */
  mark: string;
  hotel?: boolean;
  name: string;
};
export type MapLeg = { from: [number, number]; to: [number, number]; ferry?: boolean };
export type Padding = { top: number; right: number; bottom: number; left: number };

export type LeafletMapHandle = {
  zoomIn: () => void;
  zoomOut: () => void;
  fit: () => void;
  showLocation: (lat: number, lon: number, accuracyM: number) => void;
};

type Props = {
  stops: MapStop[];
  legs: MapLeg[];
  selected: string | null;
  onPin: (id: string) => void;
  onBackground: () => void;
  /** 全体表示に含める地点（省略時はすべて） */
  fitIds?: string[];
  /** 変わったときに全体表示し直す（日付・エリアの切り替え） */
  fitKey: string;
  maxFitZoom: number;
  /** 上下のバー・一覧で隠れる部分 */
  padding: Padding;
  className?: string;
};

const PIN = 30; // ピン同士がこれより近いと少し離す（px）

const LeafletMap = forwardRef<LeafletMapHandle, Props>(function LeafletMap(
  { stops, legs, selected, onPin, onBackground, fitIds, fitKey, maxFitZoom, padding, className = "" },
  ref,
) {
  const box = useRef<HTMLDivElement>(null);
  const [L, setL] = useState<typeof Leaflet | null>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const layer = useRef<Leaflet.LayerGroup | null>(null);
  const markers = useRef<Map<string, Leaflet.Marker>>(new Map());
  const here = useRef<Leaflet.LayerGroup | null>(null);
  // 最新の値をイベントから参照する
  const latest = useRef({ stops, fitIds, padding, maxFitZoom, onPin, onBackground });
  latest.current = { stops, fitIds, padding, maxFitZoom, onPin, onBackground };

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
      minZoom: 8,
      maxZoom: 18,
      zoomSnap: 0.5,
    });
    // 最初の表示位置（すぐ後で全体表示に合わせる）
    const s0 = latest.current.stops[0];
    m.setView(s0 ? [s0.lat, s0.lon] : [34.3955, 132.4596], 15, { animate: false });
    L.tileLayer(TILE_URL, { minZoom: 5, maxZoom: 18, maxNativeZoom: 18, crossOrigin: false }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    here.current = L.layerGroup().addTo(m);
    m.on("click", () => latest.current.onBackground());
    m.on("zoomend", () => {
      box.current?.setAttribute("data-zoom", String(m.getZoom()));
      declutter();
    });
    map.current = m;
    // 地図の要素の大きさが決まってから全体表示
    requestAnimationFrame(() => {
      m.invalidateSize();
      fit(false);
    });
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(box.current);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L]);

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

  /** 近すぎるピンを少しずらし、本来の位置には小さな点を残す */
  function declutter() {
    const m = map.current;
    if (!m || !m.getSize().x) return;
    const items = [...markers.current.entries()].map(([id, mk]) => {
      const p = m.latLngToContainerPoint(mk.getLatLng());
      return { id, mk, x: p.x, y: p.y, dx: 0, dy: 0 };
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
    for (const it of items) {
      const el = it.mk.getElement();
      const badge = el?.querySelector<HTMLElement>(".pin-badge");
      if (!el || !badge) continue;
      const moved = Math.hypot(it.dx, it.dy) > 2;
      badge.style.transform = moved ? `translate(${it.dx.toFixed(1)}px, ${it.dy.toFixed(1)}px)` : "";
      el.classList.toggle("is-moved", moved);
    }
  }

  // ピンと訪問順の線
  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!L || !m || !g) return;
    g.clearLayers();
    markers.current.clear();
    for (const lg of legs) {
      L.polyline([lg.from, lg.to], {
        color: lg.ferry ? "#2e6f7d" : "#c4412f",
        weight: lg.ferry ? 3 : 3.5,
        opacity: 0.9,
        dashArray: lg.ferry ? "9 7" : "0.1 8",
        lineCap: "round",
        interactive: false,
        className: `order-line ${lg.ferry ? "mode-ferry" : "mode-order"}`,
      }).addTo(g);
    }
    for (const s of stops) {
      const on = s.id === selected;
      const esc = (v: string) => v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
      const icon = L.divIcon({
        className: `map-pin${s.hotel ? " is-hotel" : ""}${on ? " is-sel" : ""}`,
        html: `<span class="pin-dot"></span><span class="pin-badge" data-testid="pin-${s.id}" data-pin="${s.id}"><span class="pin-mark">${esc(
          s.mark,
        )}</span>${on ? `<span class="pin-label">${esc(s.name)}</span>` : ""}</span>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });
      const mk = L.marker([s.lat, s.lon], {
        icon,
        keyboard: true,
        title: s.name,
        alt: s.name,
        zIndexOffset: on ? 1000 : s.hotel ? -100 : 0,
        riseOnHover: true,
      }).addTo(g);
      mk.on("click", () => latest.current.onPin(s.id));
      markers.current.set(s.id, mk);
    }
    declutter();
  }, [L, stops, legs, selected]);

  // 日付・エリアが変わったら全体表示
  useEffect(() => {
    if (map.current) fit(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, L]);

  // 一覧で選んだ地点が隠れていたら見える位置へ
  useEffect(() => {
    const m = map.current;
    const s = stops.find((x) => x.id === selected);
    if (!m || !L || !s) return;
    m.panInside(L.latLng(s.lat, s.lon), { ...opts(), padding: [24, 24] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, L]);

  useImperativeHandle(ref, () => ({
    zoomIn: () => map.current?.zoomIn(1),
    zoomOut: () => map.current?.zoomOut(1),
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
