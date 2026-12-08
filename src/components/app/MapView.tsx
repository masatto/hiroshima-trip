"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { distanceM, getPlace, type MapView as View } from "@/data/places";
import type { TripDay } from "@/data/trip";
import { DAY_META as DAYS } from "@/lib/plan/select";
import { useApp } from "@/i18n/app";
import { useOnline } from "@/lib/online";
import { getSpot } from "@/data/spots";
import { ATTRIBUTION } from "./basemap";
import { IconClose, IconExternal, IconFit, IconLocate, IconMinus, IconPlus, IconRoute } from "./Icons";
import LeafletMap, { type Basemap, type LeafletMapHandle, type MapLeg, type MapStop } from "./LeafletMap";
import MapPanel from "./MapPanel";
import Photo from "./Photo";
import { periodsAt, stopNumbers, viewsOf } from "./stops";

/**
 * 地図画面（全画面）。
 * 上：日付・エリア（市内／宮島）・訪問順の線の表示切り替え、右：現在地・全体・拡大縮小。
 * 下：選んだ地点1件のカード（番号・名前・写真・補足・詳細・経路）。未選択のときは「スポット一覧」だけ。
 * 線は訪問順を示す直線（初期状態は非表示）で、実際の道順は Google マップで確認する。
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
  const { t, tx, lang } = useApp();
  const reduce = useReducedMotion();
  const online = useOnline();
  const n = day.index + 1;
  const numbers = useMemo(() => stopNumbers(day), [day]);
  const views = viewsOf(day);
  // ホテルは非公開情報に座標が登録されているときだけ地図に出る
  const hotel = getPlace("hotel");
  const mapRef = useRef<LeafletMapHandle>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [showLegs, setShowLegs] = useState(false);
  // 「線は実際の道順ではない」の注記は、線を出した直後だけ表示（地図上のピン・名前に重ならないよう数秒で消す）
  const [legNote, setLegNote] = useState(false);
  useEffect(() => {
    setLegNote(showLegs);
    if (!showLegs) return;
    const id = window.setTimeout(() => setLegNote(false), 4500);
    return () => window.clearTimeout(id);
  }, [showLegs]);
  const [listOpen, setListOpen] = useState(false);
  const [basemap, setBasemap] = useState<Basemap | null>(null);

  // この日・このエリアの地点（番号順、ホテルは最後）
  const places = useMemo(() => {
    const ids = [...numbers.keys(), ...(view === "city" ? ["hotel"] : [])];
    return ids.map((id) => getPlace(id)!).filter((p) => p && p.view === view);
  }, [numbers, view]);

  // 同じ日のほかのエリアの地点（一覧の下に出し、タップでエリアを切り替えて選ぶ）
  const otherPlaces = useMemo(() => {
    const ids = [...numbers.keys(), ...(view !== "city" ? ["hotel"] : [])];
    return ids.map((id) => getPlace(id)!).filter((p) => p && p.view !== view && views.has(p.view as View));
  }, [numbers, view, views]);

  // 表示中のエリアにない地点が選ばれていたら解除（カードとエリアを一致させる）
  useEffect(() => {
    if (selected && !places.some((p) => p.id === selected)) onSelect(null);
  }, [places, selected, onSelect]);
  // エリア・日付を変えたら一覧は閉じる
  useEffect(() => setListOpen(false), [n, view]);

  const stops: MapStop[] = useMemo(
    () =>
      places.map((p) => ({
        id: p.id,
        lat: p.lat,
        lon: p.lon,
        mark: p.id === "hotel" ? "H" : String(numbers.get(p.id)),
        hotel: p.id === "hotel",
        label: tx(p.short ?? p.name),
        name: tx(p.name),
        major: p.major,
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
        const center = places[0] ?? hotel ?? { lat: 34.39, lon: 132.45 };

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

  const sel = places.find((p) => p.id === selected) ?? null;
  const subOf = (id: string) => {
    const pl = getPlace(id)!;
    const isHotel = id === "hotel";
    const dist = hotel && pl.view === "city" && !isHotel ? distanceM(hotel, pl) : null;
    const spot = pl.spotId ? getSpot(pl.spotId) : undefined;
    return [
      ...periodsAt(day, id).map((p) => t.periods[p]),
      ...(spot ? [tx(spot.duration)] : []),
      ...(dist !== null ? [t.map.fromHotel(dist < 975 ? `${Math.round(dist / 50) * 50}m` : `${(dist / 1000).toFixed(1)}km`)] : []),
    ].join(" · ");
  };

  const renderItem = (pl: NonNullable<ReturnType<typeof getPlace>>, other: boolean) => (
    <li key={pl.id}>
      <button
        type="button"
        onClick={() => {
          if (other) onView(pl.view as View);
          onSelect(pl.id);
          setListOpen(false);
        }}
        className="press flex w-full items-center gap-3 rounded-[14px] px-2 py-2 text-left"
        data-testid={`list-${pl.id}`}
      >
        <span
          className={`font-latin flex h-7 w-7 flex-none items-center justify-center rounded-full text-[12px] font-semibold text-white ${
            pl.id === "hotel" ? "bg-hotel" : "bg-ink-1"
          }`}
        >
          {pl.id === "hotel" ? "H" : numbers.get(pl.id)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold">{tx(pl.name)}</span>
          <span className="block truncate text-[12.5px] text-ink-2">{subOf(pl.id)}</span>
        </span>
      </button>
    </li>
  );

  // 上：日付・エリア（約 104px）。下：ドック（5.4rem）＋カード（選択時）または一覧ボタン
  const TOP = 112;
  const DOCK = 86;
  const BOTTOM = DOCK + (sel ? 192 : listOpen ? 300 : 64); // カードの高さ（文字を大きくした分を含む）
  const slide = reduce
    ? {}
    : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 12 }, transition: { duration: 0.22, ease: [0.2, 0.8, 0.2, 1] as const } };

  return (
    <div className="map-screen fixed inset-0 z-[5] bg-[#f3f0e9]" data-testid="trip-map" data-day={n} data-view={view}>
      {online ? (
        <LeafletMap
          ref={mapRef}
          stops={stops}
          legs={legs}
          showLegs={showLegs}
          selected={selected}
          onPin={(id) => {
            // 1回目でカード、選択中のピンをもう一度タップすると詳細
            if (id === selected) onOpen(id);
            else onSelect(id);
            setListOpen(false);
          }}
          onBackground={() => {
            onSelect(null);
            setListOpen(false);
          }}
          fitIds={fitStops.map((s) => s.id)}
          fitKey={`${n}-${view}-${fitStops.map((s) => s.id).join(",")}`}
          maxFitZoom={MAX_FIT_ZOOM[view]}
          padding={{ top: TOP + 24, bottom: BOTTOM + 16, left: 32, right: 72 }}
          lang={lang}
          onBasemap={setBasemap}
          className="absolute inset-0"
        />
      ) : (
        // オフライン：地図タイルは保存しないので、端末内で描く簡易地図に切り替える
        <div className="absolute inset-x-0" style={{ top: `calc(env(safe-area-inset-top) + ${TOP}px)`, bottom: BOTTOM }}>
          <MapPanel day={n} view={view} selected={selected} onSelect={onSelect} onOpen={onOpen} showNote={false} className="h-full" />
        </div>
      )}

      {/* 上：日付とエリア、訪問順の線 */}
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
                  <span className="relative text-[12px] opacity-90">{tx(d.weekday)}</span>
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
          <button
            type="button"
            aria-pressed={showLegs}
            onClick={() => setShowLegs((v) => !v)}
            className={`press hit pointer-events-auto flex min-h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold shadow-[0_6px_18px_-10px_rgba(0,0,0,.35)] ${
              showLegs ? "bg-ink-1 text-white" : "bar text-ink-2"
            }`}
            data-testid="map-order-toggle"
          >
            <svg width="18" height="6" aria-hidden className="flex-none">
              <line x1="2" y1="3" x2="16" y2="3" stroke={showLegs ? "#fff" : "#c4412f"} strokeWidth="2" strokeLinecap="round" strokeDasharray="2 4" />
            </svg>
            {t.map.orderToggle}
          </button>
        </div>
        {showLegs && legNote && (
          <p className="bar pointer-events-auto mx-auto mt-2 w-fit max-w-[92%] rounded-full px-3 py-1.5 text-center text-[12.5px] text-ink-2" data-testid="map-note">
            {t.map.orderNote}
          </p>
        )}
        {toast && (
          <p className="pointer-events-auto mx-auto mt-2 w-fit max-w-[92%] rounded-full bg-ink-1 px-4 py-2 text-center text-[12.5px] text-white" role="status" data-testid="map-toast">
            {toast}
          </p>
        )}
      </div>

      {/* 右：地図の操作（親指の届く下側） */}
      {online && !listOpen && (
        <div
          className="absolute right-3 z-[1100] flex flex-col gap-2 transition-[bottom] duration-200"
          style={{ bottom: `calc(${BOTTOM + 10}px + env(safe-area-inset-bottom))` }}
        >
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

      {/* 下：選んだ地点のカード／スポット一覧 */}
      <div className="absolute inset-x-0 z-[1100] px-3" style={{ bottom: "calc(5.4rem + env(safe-area-inset-bottom))" }}>
        <div className="mx-auto max-w-[460px]">
          <AnimatePresence mode="wait" initial={false}>
            {sel ? (
              <motion.article
                key={`card-${sel.id}`}
                {...slide}
                className="bar rounded-[22px] p-3 shadow-[0_14px_34px_-14px_rgba(0,0,0,.45)]"
                data-testid="map-card"
                data-card={sel.id}
              >
                <div className="flex items-start gap-3">
                  {sel.spotId ? (
                    <Photo spotId={sel.spotId} decorative sizes="64px" className="h-16 w-16 flex-none rounded-[14px]" />
                  ) : null}
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="flex items-center gap-2">
                      <span
                        className={`font-latin flex h-6 min-w-6 flex-none items-center justify-center rounded-full px-1 text-[12px] font-semibold text-white ${
                          sel.id === "hotel" ? "bg-hotel" : "bg-vermilion"
                        }`}
                      >
                        {sel.id === "hotel" ? "H" : numbers.get(sel.id)}
                      </span>
                      <span className="truncate text-[16px] font-semibold tracking-[-0.01em]" data-testid="map-card-name">
                        {tx(sel.name)}
                      </span>
                    </p>
                    <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-ink-2">{subOf(sel.id)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelect(null)}
                    aria-label={t.map.close}
                    className="press hit -mr-1 -mt-1 flex h-9 w-9 flex-none items-center justify-center rounded-full text-ink-2"
                    data-testid="map-card-close"
                  >
                    <IconClose className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onOpen(sel.id)}
                    className="press min-h-11 rounded-full bg-ink-1/[0.06] text-[13px] font-semibold"
                    data-testid={`card-detail-${sel.id}`}
                  >
                    {t.map.details}
                  </button>
                  <a
                    href={legUrl(day, sel.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-disabled={!online}
                    onClick={(e) => !online && e.preventDefault()}
                    className={`press flex min-h-11 items-center justify-center gap-1 rounded-full bg-ink-1 text-[13px] font-semibold text-white ${online ? "" : "opacity-40"}`}
                    data-testid={`card-route-${sel.id}`}
                  >
                    <IconRoute className="h-3.5 w-3.5" />
                    {t.map.route}
                    <IconExternal className="h-3 w-3 opacity-70" />
                  </a>
                </div>
              </motion.article>
            ) : listOpen ? (
              <motion.section
                key="list"
                {...slide}
                className="bar flex max-h-[min(300px,42svh)] flex-col rounded-[22px] shadow-[0_14px_34px_-14px_rgba(0,0,0,.45)]"
                aria-label={t.map.list}
                data-testid="map-list"
              >
                <header className="flex items-center justify-between px-4 pb-1 pt-3">
                  <h2 className="text-[13px] font-semibold">
                    {t.map.list} <span className="font-normal text-ink-2">· {t.map[view]}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setListOpen(false)}
                    aria-label={t.map.close}
                    className="press hit flex h-8 w-8 items-center justify-center rounded-full text-ink-2"
                    data-testid="map-list-close"
                  >
                    <IconClose className="h-4 w-4" />
                  </button>
                </header>
                <ul className="overflow-y-auto overscroll-contain px-2 pb-2">
                  {places.map((pl) => renderItem(pl, false))}
                  {otherPlaces.length > 0 && (
                    <>
                      <li className="px-2 pb-1 pt-3 text-[12px] font-semibold text-ink-2" data-testid="map-list-other">
                        {t.map.otherArea(t.map[otherPlaces[0].view as View])}
                      </li>
                      {otherPlaces.map((pl) => renderItem(pl, true))}
                    </>
                  )}
                </ul>
              </motion.section>
            ) : (
              <motion.div key="idle" {...slide} className="flex">
                {places.length ? (
                  <button
                    type="button"
                    onClick={() => setListOpen(true)}
                    className="bar press flex min-h-11 items-center gap-2 rounded-full pl-3 pr-4 text-[13px] font-semibold shadow-[0_8px_22px_-12px_rgba(0,0,0,.45)]"
                    data-testid="map-list-open"
                  >
                    <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                      <path d="M7 5h10M7 10h10M7 15h10" />
                      <circle cx="3.2" cy="5" r=".6" fill="currentColor" />
                      <circle cx="3.2" cy="10" r=".6" fill="currentColor" />
                      <circle cx="3.2" cy="15" r=".6" fill="currentColor" />
                    </svg>
                    {t.map.list}
                    <span className="font-latin rounded-full bg-ink-1/[0.07] px-1.5 text-[12.5px]">{places.length}</span>
                  </button>
                ) : (
                  <p className="bar rounded-[18px] px-4 py-3 text-[13px] text-ink-2" data-testid="map-empty">
                    {t.map.noStops}{" "}
                    {[...views]
                      .filter((v) => v !== view)
                      .map((v) => (
                        <button key={v} type="button" className="font-semibold underline underline-offset-2" onClick={() => onView(v as View)}>
                          {t.map.other(t.map[v as View])}
                        </button>
                      ))}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          {/* 出典（常に表示） */}
          <p className="mt-1.5 w-fit rounded-full bg-white/80 px-2 py-0.5 text-[10.5px] leading-tight text-ink-2" data-testid="map-attribution">
            {!online ? (
              t.map.offline
            ) : basemap === "raster" ? (
              <>
                {t.map.tiles}{" "}
                <a href={ATTRIBUTION.gsi.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  {t.map.tilesSource}
                </a>{" "}
                · Leaflet
              </>
            ) : (
              <>
                {t.map.mapData}{" "}
                {[ATTRIBUTION.ofm, ATTRIBUTION.omt, ATTRIBUTION.osm].map((a) => (
                  <a key={a.href} href={a.href} target="_blank" rel="noopener noreferrer" className="mr-1 underline underline-offset-2">
                    {a.label}
                  </a>
                ))}
                · Leaflet
              </>
            )}
          </p>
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
