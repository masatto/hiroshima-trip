"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { distanceM, getPlace, type MapView as View } from "@/data/places";
import { DAYS, type TripDay } from "@/data/trip";
import { useApp } from "@/i18n/app";
import { useOnline } from "@/lib/online";
import { IconExternal, IconFit, IconLocate, IconMinus, IconPlus, IconRoute } from "./Icons";
import LeafletMap, { TILE_SOURCE_URL, type LeafletMapHandle, type MapLeg, type MapStop } from "./LeafletMap";
import MapPanel from "./MapPanel";
import { periodsAt, stopNumbers, viewsOf } from "./stops";

/**
 * 地図画面（全画面）。
 * 上：日付とエリア（市内／宮島）、右：現在地・全体・拡大縮小、下：その日の地点の一覧（地図と選択を連動）。
 * ピンをタップすると詳細のボトムシートを開く。線は訪問順を示す直線で、実際の道順は Google マップで確認する。
 */

type Props = {
  day: TripDay;
  todayDay: number | null;
  view: View;
  selected: string | null;
  onDay: (n: number) => void;
  onView: (v: View) => void;
  onSelect: (id: string | null) => void;
  onOpen: (placeId: string) => void;
};

/** エリアごとの全体表示の最大ズーム（市内は街区、宮島は参道が見える程度） */
const MAX_FIT_ZOOM: Record<View, number> = { city: 15.5, miyajima: 16.5 };
/** 全体表示に含めない遠い地点（宮島の日の宮島口：島の中を大きく見せる） */
const FIT_EXCLUDE = new Set(["miyajimaguchi"]);
/** 現在地がこれより遠いときは地図を動かさない */
const FAR_M = 30_000;

/** 前の地点からの経路（Google マップ）。前の地点が分からないときは現在地から */
export function legUrl(day: TripDay, placeId: string) {
  const to = getPlace(placeId);
  if (!to) return "";
  const seg = day.route.find((r) => r.to === placeId);
  const from = seg ? getPlace(seg.from) : undefined;
  const mode = seg?.mode === "walk" ? "walking" : "transit";
  const q = new URLSearchParams({ api: "1", destination: to.mapQuery, travelmode: mode });
  if (from) q.set("origin", from.mapQuery);
  return `https://www.google.com/maps/dir/?${q.toString().replace(/\+/g, "%20")}`;
}

export default function MapView({ day, todayDay, view, selected, onDay, onView, onSelect, onOpen }: Props) {
  const { t, tx } = useApp();
  const reduce = useReducedMotion();
  const online = useOnline();
  const n = day.index + 1;
  const numbers = useMemo(() => stopNumbers(day), [day]);
  const views = viewsOf(day);
  const hotel = getPlace("hotel")!;
  const mapRef = useRef<LeafletMapHandle>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  // この日・このエリアの地点（番号順、ホテルは最後）
  const places = useMemo(() => {
    const ids = [...numbers.keys(), ...(view === "city" ? ["hotel"] : [])];
    return ids.map((id) => getPlace(id)!).filter((p) => p && p.view === view);
  }, [numbers, view]);

  const stops: MapStop[] = useMemo(
    () =>
      places.map((p) => ({
        id: p.id,
        lat: p.lat,
        lon: p.lon,
        mark: p.id === "hotel" ? "H" : String(numbers.get(p.id)),
        hotel: p.id === "hotel",
        name: tx(p.name),
      })),
    [places, numbers, tx],
  );
  const fitStops = useMemo(() => {
    const f = stops.filter((s) => !FIT_EXCLUDE.has(s.id));
    return f.length ? f : stops;
  }, [stops]);
  const legs: MapLeg[] = useMemo(
    () =>
      day.route
        .map((r) => [getPlace(r.from), getPlace(r.to), r.mode] as const)
        .filter(([a, b]) => a && b && a.view === view && b.view === view)
        .map(([a, b, mode]) => ({ from: [a!.lat, a!.lon], to: [b!.lat, b!.lon], ferry: mode === "ferry" })),
    [day, view],
  );

  // 一覧：選択中のカードを見える位置へ
  useEffect(() => {
    if (!selected || !rail.current) return;
    const card = rail.current.querySelector<HTMLElement>(`[data-card="${selected}"]`);
    card?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", inline: "center", block: "nearest" });
  }, [selected, reduce]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const locate = () => {
    if (!("geolocation" in navigator)) return setToast(t.map.locFail);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude: lat, longitude: lon, accuracy } = pos.coords;
        const center = places[0] ?? hotel;
        if (distanceM({ lat, lon }, center) > FAR_M) return setToast(t.map.locFar);
        mapRef.current?.showLocation(lat, lon, accuracy);
      },
      (err) => {
        setLocating(false);
        setToast(err.code === err.PERMISSION_DENIED ? t.map.locDenied : t.map.locFail);
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  };

  // 上：日付・エリア（約 104px）、下：一覧＋ドック
  const TOP = 112;
  const BOTTOM = 232;

  return (
    <div className="map-screen fixed inset-0 z-[5] bg-[#eeece7]" data-testid="trip-map" data-day={n} data-view={view}>
      {online ? (
        <LeafletMap
          ref={mapRef}
          stops={stops}
          legs={legs}
          selected={selected}
          onPin={(id) => {
            onSelect(id);
            onOpen(id);
          }}
          onBackground={() => onSelect(null)}
          fitIds={fitStops.map((s) => s.id)}
          fitKey={`${n}-${view}-${fitStops.map((s) => s.id).join(",")}`}
          maxFitZoom={MAX_FIT_ZOOM[view]}
          padding={{ top: TOP + 20, bottom: BOTTOM + 12, left: 40, right: 72 }}
          className="absolute inset-0"
        />
      ) : (
        // オフライン：地図タイルは保存しないので、端末内で描く簡易地図に切り替える
        <div className="absolute inset-x-0" style={{ top: `calc(env(safe-area-inset-top) + ${TOP}px)`, bottom: BOTTOM }}>
          <MapPanel day={n} view={view} selected={selected} onSelect={onSelect} onOpen={onOpen} showNote={false} className="h-full" />
        </div>
      )}

      {/* 上：日付とエリア */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1100] px-3 pt-[calc(env(safe-area-inset-top)+0.6rem)]">
        <div className="bar pointer-events-auto mx-auto flex max-w-[460px] items-center gap-1.5 rounded-[22px] p-1.5 shadow-[0_8px_24px_-12px_rgba(0,0,0,.35)]">
          <div role="tablist" aria-label={t.tabs.trip} className="grid flex-1 grid-cols-3 gap-1" data-testid="day-switcher">
            {DAYS.map((d) => {
              const k = d.index + 1;
              const on = k === n;
              return (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => onDay(k)}
                  className={`press relative flex h-11 items-center justify-center gap-1 rounded-[16px] ${on ? "text-white" : "text-ink-2"}`}
                  data-testid={`day-${k}`}
                >
                  {on && (
                    <motion.span
                      layoutId={reduce ? undefined : "map-day-pill"}
                      className="absolute inset-0 rounded-[16px] bg-ink-1"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                  <span className="font-latin relative text-[16px] font-semibold tracking-[-0.02em]">{d.date.slice(8)}</span>
                  <span className="relative text-[11px] opacity-75">{tx(d.weekday)}</span>
                  {todayDay === k && <span className="relative h-1.5 w-1.5 rounded-full bg-vermilion" aria-label={t.today} />}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mx-auto mt-2 flex max-w-[460px] items-center justify-between gap-2">
          <div role="tablist" aria-label={t.tabs.map} className="bar pointer-events-auto flex rounded-full p-1 shadow-[0_6px_18px_-10px_rgba(0,0,0,.35)]">
            {(["city", "miyajima"] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => onView(v)}
                className={`press hit relative min-h-8 rounded-full px-3.5 text-[12.5px] font-semibold ${
                  view === v ? "bg-ink-1 text-white" : "text-ink-2"
                }`}
                data-testid={`map-view-${v}`}
              >
                {t.map[v]}
                {views.has(v) && view !== v && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-vermilion" />}
              </button>
            ))}
          </div>
          <p
            className="bar pointer-events-auto flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium text-ink-2 shadow-[0_6px_18px_-10px_rgba(0,0,0,.35)]"
            data-testid="map-note"
          >
            <svg width="22" height="6" aria-hidden className="flex-none">
              <line x1="3" y1="3" x2="20" y2="3" stroke="#c4412f" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.1 6" />
            </svg>
            {t.map.orderLine}
          </p>
        </div>
        {toast && (
          <p className="pointer-events-auto mx-auto mt-2 w-fit max-w-[92%] rounded-full bg-ink-1 px-4 py-2 text-center text-[12.5px] text-white" role="status" data-testid="map-toast">
            {toast}
          </p>
        )}
      </div>

      {/* 右：地図の操作（親指の届く下側） */}
      {online && (
        <div className="absolute right-3 z-[1100] flex flex-col gap-2" style={{ bottom: `calc(${BOTTOM + 14}px + env(safe-area-inset-bottom))` }}>
          <CtrlButton label={t.map.locate} onClick={locate} testId="map-locate" busy={locating}>
            <IconLocate className="h-[19px] w-[19px]" />
          </CtrlButton>
          <CtrlButton label={t.map.fit} onClick={() => mapRef.current?.fit()} testId="map-fit">
            <IconFit className="h-[19px] w-[19px]" />
          </CtrlButton>
          <div className="bar flex flex-col overflow-hidden rounded-[16px] shadow-[0_6px_18px_-10px_rgba(0,0,0,.4)]">
            <button type="button" onClick={() => mapRef.current?.zoomIn()} aria-label={t.map.zoomIn} className="press flex h-11 w-11 items-center justify-center" data-testid="map-zoom-in">
              <IconPlus className="h-[18px] w-[18px]" />
            </button>
            <span className="mx-2 h-px bg-hair" />
            <button type="button" onClick={() => mapRef.current?.zoomOut()} aria-label={t.map.zoomOut} className="press flex h-11 w-11 items-center justify-center" data-testid="map-zoom-out">
              <IconMinus className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
      )}

      {/* 下：その日の地点（地図のピンと選択を連動） */}
      <div className="absolute inset-x-0 z-[1100]" style={{ bottom: "calc(5.4rem + env(safe-area-inset-bottom))" }}>
        <div className="flex items-end justify-between px-4 pb-1.5">
          <p className="rounded-full bg-white/85 px-2 py-0.5 text-[10.5px] text-ink-2" data-testid="map-attribution">
            {online ? (
              <>
                {t.map.tiles}{" "}
                <a href={TILE_SOURCE_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  {t.map.tilesSource}
                </a>{" "}
                · Leaflet
              </>
            ) : (
              t.map.offline
            )}
          </p>
        </div>
        <div ref={rail} className="rail gap-2 scroll-px-4 px-4 pb-1" data-testid="map-stops" aria-label={t.map.stops}>
          {places.length === 0 && (
            <p className="bar rounded-[18px] px-4 py-4 text-[13px] text-ink-2">
              {t.map.noStops}{" "}
              {[...views].filter((v) => v !== view).map((v) => (
                <button key={v} type="button" className="font-semibold underline underline-offset-2" onClick={() => onView(v as View)}>
                  {t.map.other(t.map[v as View])}
                </button>
              ))}
            </p>
          )}
          {places.map((pl) => {
            const on = selected === pl.id;
            const isHotel = pl.id === "hotel";
            const dist = pl.view === "city" && !isHotel ? distanceM(hotel, pl) : null;
            const sub = [
              ...periodsAt(day, pl.id).map((p) => t.periods[p]),
              ...(dist !== null ? [t.map.fromHotel(dist < 975 ? `${Math.round(dist / 50) * 50}m` : `${(dist / 1000).toFixed(1)}km`)] : []),
            ].join(" · ");
            return (
              <article
                key={pl.id}
                data-card={pl.id}
                aria-current={on ? "true" : undefined}
                className={`w-[min(78vw,300px)] rounded-[20px] p-1.5 transition-shadow ${
                  on ? "bg-surface shadow-[0_14px_30px_-12px_rgba(0,0,0,.45),inset_0_0_0_1.5px_var(--color-ink-1)]" : "bar shadow-[0_10px_24px_-14px_rgba(0,0,0,.4)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(pl.id)}
                  aria-pressed={on}
                  className="press flex w-full items-center gap-3 rounded-[14px] px-2 py-2 text-left"
                  data-testid={`card-${pl.id}`}
                >
                  <span
                    className={`font-latin flex h-7 w-7 flex-none items-center justify-center rounded-full text-[12px] font-semibold text-white ${
                      isHotel ? "bg-hotel" : on ? "bg-vermilion" : "bg-ink-1"
                    }`}
                  >
                    {isHotel ? "H" : numbers.get(pl.id)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-semibold">{tx(pl.name)}</span>
                    {sub && <span className="block truncate text-[11.5px] text-ink-2">{sub}</span>}
                  </span>
                </button>
                <div className="grid grid-cols-2 gap-1.5 px-1 pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(pl.id);
                      onOpen(pl.id);
                    }}
                    className="press min-h-10 rounded-full bg-ink-1/[0.06] text-[12.5px] font-semibold"
                    data-testid={`card-detail-${pl.id}`}
                  >
                    {t.map.details}
                  </button>
                  <a
                    href={legUrl(day, pl.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-disabled={!online}
                    onClick={(e) => !online && e.preventDefault()}
                    className={`press flex min-h-10 items-center justify-center gap-1 rounded-full bg-ink-1 text-[12.5px] font-semibold text-white ${online ? "" : "opacity-40"}`}
                    data-testid={`card-route-${pl.id}`}
                  >
                    <IconRoute className="h-3.5 w-3.5" />
                    {t.map.route}
                    <IconExternal className="h-3 w-3 opacity-70" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CtrlButton({ label, onClick, testId, busy, children }: { label: string; onClick: () => void; testId: string; busy?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`bar press flex h-11 w-11 items-center justify-center rounded-[16px] shadow-[0_6px_18px_-10px_rgba(0,0,0,.4)] ${busy ? "animate-pulse" : ""}`}
      data-testid={testId}
    >
      {children}
    </button>
  );
}
