"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useRef, useState } from "react";
import { ATTRIBUTION, GSI_TILE_URL } from "@/components/app/basemap";
import { useI18n } from "@/i18n/I18nProvider";
import { PT } from "@/i18n/planner";
import { Btn, FullScreen } from "./ui";

/**
 * 地図をタップして位置を選ぶ（S-10）。地図の画面と同じ Leaflet を使い、背景は国土地理院の淡色地図。
 * タイルは表示に必要な分だけ通常どおり読み込む（一括取得・保存はしない）。
 */
export default function PickMap({
  lat,
  lon,
  onPick,
  onClose,
}: {
  lat?: number;
  lon?: number;
  onPick: (lat: number, lon: number) => void;
  onClose: () => void;
}) {
  const { lang } = useI18n();
  const t = PT[lang];
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ lat: number; lon: number } | null>(lat !== undefined && lon !== undefined ? { lat, lon } : null);

  useEffect(() => {
    let alive = true;
    let map: Leaflet.Map | null = null;
    import("leaflet").then((mod) => {
      const L = (mod.default ?? mod) as typeof Leaflet;
      if (!alive || !box.current) return;
      map = L.map(box.current, { zoomControl: true, attributionControl: false, minZoom: 9, maxZoom: 18 });
      L.tileLayer(GSI_TILE_URL, { minZoom: 5, maxZoom: 18, maxNativeZoom: 18 }).addTo(map);
      const start: [number, number] = lat !== undefined && lon !== undefined ? [lat, lon] : [34.3955, 132.4596];
      map.setView(start, lat !== undefined ? 16 : 13, { animate: false });
      const icon = L.divIcon({
        className: "",
        html: '<span style="display:block;width:22px;height:22px;border-radius:50%;background:#c8432b;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></span>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      let marker: Leaflet.Marker | null = lat !== undefined && lon !== undefined ? L.marker(start, { icon }).addTo(map) : null;
      map.on("click", (e: Leaflet.LeafletMouseEvent) => {
        const p = { lat: Math.round(e.latlng.lat * 1e6) / 1e6, lon: Math.round(e.latlng.lng * 1e6) / 1e6 };
        if (marker) marker.setLatLng([p.lat, p.lon]);
        else if (map) marker = L.marker([p.lat, p.lon], { icon }).addTo(map);
        setPos(p);
      });
      requestAnimationFrame(() => map?.invalidateSize());
    });
    return () => {
      alive = false;
      map?.remove();
    };
    // 最初の位置だけ使う
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <FullScreen
      open
      onClose={onClose}
      title={t.pickOnMap}
      testId="pick-map"
      footer={
        <div className="flex items-center gap-3">
          <p className="font-latin min-w-0 flex-1 truncate text-[13px] text-ink-2" data-testid="pick-pos">
            {pos ? `${pos.lat.toFixed(5)}, ${pos.lon.toFixed(5)}` : t.pickHint}
          </p>
          <Btn primary disabled={!pos} onClick={() => pos && onPick(pos.lat, pos.lon)} testId="pick-done">
            {t.pickDone}
          </Btn>
        </div>
      }
    >
      <div className="relative h-full min-h-[60svh]">
        <div ref={box} className="absolute inset-0" data-testid="pick-map-canvas" />
        <a
          href={ATTRIBUTION.gsi.href}
          target="_blank"
          rel="noreferrer"
          className="absolute bottom-1 right-1 z-[500] rounded bg-white/85 px-1.5 py-0.5 text-[10.5px] text-ink-2"
        >
          {lang === "ko" ? "지리원 타일" : "地理院タイル"}
        </a>
      </div>
    </FullScreen>
  );
}
