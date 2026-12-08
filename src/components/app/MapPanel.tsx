"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { getPlace, type MapView, type Place } from "@/data/places";
import { useTrip } from "@/lib/plan/store";
import { useApp } from "@/i18n/app";
import { IconArrow } from "./Icons";
import { stopNumbers } from "./stops";

/**
 * オリジナルの SVG 概略図。
 * 実際の緯度経度を投影しているので位置関係は正しいが、川・道・海岸線は簡略化している。
 * 選択中の日の地点に合わせて表示範囲を自動で決める（地図タイル・API キー不要、オフラインでも表示）。
 */

type LatLon = [number, number];
type Bounds = { n: number; s: number; w: number; e: number };

const BG: Record<
  MapView,
  {
    fallback: Bounds;
    rivers?: LatLon[][];
    roads?: LatLon[][];
    parks?: LatLon[][];
    land?: LatLon[][];
    labels: { at: LatLon; ja: string; ko: string; water?: boolean }[];
  }
> = {
  city: {
    fallback: { n: 34.4072, s: 34.3852, w: 132.4425, e: 132.4835 },
    rivers: [
      [
        [34.42, 132.4525],
        [34.4075, 132.4518],
        [34.4005, 132.4513],
        [34.3965, 132.4517],
        [34.3925, 132.4502],
        [34.388, 132.4492],
        [34.37, 132.448],
      ],
      [
        [34.3968, 132.4522],
        [34.3955, 132.4537],
        [34.3925, 132.4542],
        [34.3885, 132.4548],
        [34.37, 132.457],
      ],
      [
        [34.42, 132.4682],
        [34.4075, 132.4688],
        [34.4035, 132.4693],
        [34.3995, 132.4699],
        [34.3955, 132.4712],
        [34.3915, 132.4719],
        [34.3875, 132.4716],
        [34.37, 132.4708],
      ],
      [
        [34.4002, 132.4705],
        [34.3985, 132.4745],
        [34.3968, 132.4785],
        [34.3945, 132.481],
        [34.388, 132.49],
      ],
      [
        [34.42, 132.4395],
        [34.4, 132.4405],
        [34.385, 132.438],
        [34.37, 132.436],
      ],
    ],
    roads: [
      [
        [34.3893, 132.44],
        [34.3895, 132.456],
        [34.3897, 132.465],
        [34.3899, 132.49],
      ],
      [
        [34.3957, 132.44],
        [34.3953, 132.456],
        [34.3942, 132.464],
        [34.3936, 132.469],
        [34.3955, 132.4735],
        [34.3975, 132.4755],
      ],
      [
        [34.41, 132.4594],
        [34.3955, 132.4598],
        [34.38, 132.4602],
      ],
    ],
    parks: [
      [
        [34.3958, 132.452],
        [34.3955, 132.4537],
        [34.3905, 132.4546],
        [34.3893, 132.453],
        [34.3893, 132.4505],
        [34.3925, 132.4503],
      ],
      [
        [34.4048, 132.457],
        [34.4048, 132.4618],
        [34.4005, 132.4618],
        [34.4005, 132.457],
      ],
      [
        [34.4018, 132.4662],
        [34.4018, 132.4692],
        [34.3995, 132.4694],
        [34.3995, 132.4664],
      ],
    ],
    labels: [
      { at: [34.3862, 132.4505], ja: "本川", ko: "혼카와", water: true },
      { at: [34.3866, 132.457], ja: "元安川", ko: "모토야스강", water: true },
      { at: [34.3866, 132.4738], ja: "京橋川", ko: "교바시강", water: true },
      { at: [34.3888, 132.4675], ja: "平和大通り", ko: "평화대로" },
    ],
  },
  miyajima: {
    fallback: { n: 34.3138, s: 34.2928, w: 132.2995, e: 132.3345 },
    land: [
      [
        [34.34, 132.27],
        [34.318, 132.2955],
        [34.3135, 132.2995],
        [34.311, 132.3045],
        [34.3125, 132.311],
        [34.316, 132.318],
        [34.32, 132.326],
        [34.324, 132.332],
        [34.33, 132.35],
        [34.34, 132.35],
      ],
      [
        [34.27, 132.27],
        [34.2975, 132.27],
        [34.2985, 132.31],
        [34.2985, 132.315],
        [34.2975, 132.3172],
        [34.2955, 132.3188],
        [34.2953, 132.32],
        [34.298, 132.3203],
        [34.2993, 132.3205],
        [34.3008, 132.3214],
        [34.303, 132.3235],
        [34.3025, 132.327],
        [34.3, 132.33],
        [34.297, 132.334],
        [34.29, 132.345],
        [34.27, 132.35],
      ],
    ],
    labels: [
      { at: [34.3068, 132.3125], ja: "大野瀬戸", ko: "오노 해협", water: true },
      { at: [34.2948, 132.3095], ja: "宮島", ko: "미야지마" },
    ],
  },
};

const MIN_SPAN_M: Record<MapView, number> = { city: 1100, miyajima: 620 };
/** 表示範囲の計算から外す遠い地点（画面の端に寄せて表示） */
const EDGE_ONLY = new Set(["miyajimaguchi"]);
const M_PER_DEG_LAT = 111_320;

function fitBounds(points: Place[], view: MapView, aspect: number): Bounds {
  const base = points.length ? null : BG[view].fallback;
  let n: number, s: number, w: number, e: number;
  if (base) ({ n, s, w, e } = base);
  else {
    n = Math.max(...points.map((p) => p.lat));
    s = Math.min(...points.map((p) => p.lat));
    e = Math.max(...points.map((p) => p.lon));
    w = Math.min(...points.map((p) => p.lon));
  }
  const midLat = (n + s) / 2;
  const k = Math.cos((midLat * Math.PI) / 180);
  // メートル換算の幅・高さ（余白込み）
  let wm = Math.max((e - w) * k * M_PER_DEG_LAT * 1.5, MIN_SPAN_M[view]);
  let hm = Math.max((n - s) * M_PER_DEG_LAT * 1.45, MIN_SPAN_M[view] * 0.8);
  if (wm / hm > aspect) hm = wm / aspect;
  else wm = hm * aspect;
  const cx = (w + e) / 2;
  const cy = midLat;
  const dLon = wm / (k * M_PER_DEG_LAT) / 2;
  const dLat = hm / M_PER_DEG_LAT / 2;
  return { n: cy + dLat, s: cy - dLat, w: cx - dLon, e: cx + dLon };
}

type Props = {
  day: number;
  view: MapView;
  selected: string | null;
  onSelect: (placeId: string | null) => void;
  onOpen: (placeId: string) => void;
  className?: string;
  /** 右上の注記を出すか */
  showNote?: boolean;
  /** 日程ページの簡易プレビュー（方位・縮尺を省略） */
  preview?: boolean;
};

export default function MapPanel({
  day,
  view,
  selected,
  onSelect,
  onOpen,
  className = "",
  showNote = true,
  preview = false,
}: Props) {
  const { t, lang, tx } = useApp();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 360, h: 420 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0)
        setSize({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { days } = useTrip();
  const d = days[day - 1];
  const numbers = useMemo(() => stopNumbers(d), [d]);
  const places = useMemo(() => {
    const ids = new Set<string>([...numbers.keys()]);
    if (view === "city") ids.add("hotel");
    if (day === 2 && view === "miyajima") ids.add("otorii");
    return [...ids]
      .map((id) => getPlace(id)!)
      .filter((p) => p && p.view === view);
  }, [numbers, view, day]);

  const b = useMemo(() => {
    const focus = places.filter((p) => !EDGE_ONLY.has(p.id));
    return fitBounds(focus.length ? focus : places, view, size.w / size.h);
  }, [places, view, size]);
  const k = Math.cos((((b.n + b.s) / 2) * Math.PI) / 180);
  const x = (lon: number) => ((lon - b.w) / (b.e - b.w)) * size.w;
  const y = (lat: number) => ((b.n - lat) / (b.n - b.s)) * size.h;
  const mPerPx = ((b.e - b.w) * k * M_PER_DEG_LAT) / size.w;
  const path = (pts: LatLon[], close = false) =>
    pts
      .map(
        ([la, lo], i) =>
          `${i ? "L" : "M"}${x(lo).toFixed(1)} ${y(la).toFixed(1)}`,
      )
      .join(" ") + (close ? "Z" : "");
  const arc = (a: Place, c: Place, bend: number) => {
    const x1 = x(a.lon),
      y1 = y(a.lat),
      x2 = x(c.lon),
      y2 = y(c.lat);
    const cx = (x1 + x2) / 2 - (y2 - y1) * bend,
      cy = (y1 + y2) / 2 + (x2 - x1) * bend;
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };

  const segs = d.route.filter(
    (r) => getPlace(r.from)?.view === view && getPlace(r.to)?.view === view,
  );
  const bg = BG[view];
  const scaleM =
    [100, 200, 250, 500, 1000].find((m) => m / mPerPx > size.w * 0.14) ?? 1000;
  const key = `${day}-${view}-${size.w}x${size.h}`;
  const sel = selected ? getPlace(selected) : null;

  // ピンの表示位置：画面外は端に寄せ、重なるピンは少し離して引き出し線でつなぐ
  const PAD = 18;
  const pins = places.map((pl) => {
    const tx0 = x(pl.lon),
      ty0 = y(pl.lat);
    const px = Math.min(size.w - PAD, Math.max(PAD, tx0));
    const py = Math.min(size.h - PAD, Math.max(PAD, ty0));
    return { pl, tx: tx0, ty: ty0, px, py, edge: px !== tx0 || py !== ty0 };
  });
  for (let iter = 0; iter < 40; iter++) {
    for (let i = 0; i < pins.length; i++)
      for (let j = i + 1; j < pins.length; j++) {
        const a = pins[i],
          c = pins[j];
        let dx = c.px - a.px,
          dy = c.py - a.py;
        let dist = Math.hypot(dx, dy);
        const min = 27;
        if (dist >= min) continue;
        if (dist < 0.01) {
          dx = 1;
          dy = 0.3;
          dist = 1;
        }
        const push = (min - dist) / 2;
        a.px -= (dx / dist) * push;
        a.py -= (dy / dist) * push;
        c.px += (dx / dist) * push;
        c.py += (dy / dist) * push;
      }
  }

  return (
    <div
      ref={box}
      className={`relative overflow-hidden bg-[#ebe7df] ${className}`}
      data-testid={preview ? "map-preview" : "map-schematic"}
      data-view={view}
      data-day={day}
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelect(null);
      }}
    >
      <svg
        viewBox={`0 0 ${size.w} ${size.h}`}
        className="absolute inset-0 h-full w-full"
        aria-hidden
        onClick={() => onSelect(null)}
      >
        {view === "miyajima" && (
          <>
            <rect width={size.w} height={size.h} fill="#d3e0e2" />
            {bg.land!.map((p, i) => (
              <path
                key={i}
                d={path(p, true)}
                fill="#ebe7df"
                stroke="#d6d0c4"
                strokeWidth={1}
              />
            ))}
          </>
        )}
        {bg.parks?.map((p, i) => (
          <path key={i} d={path(p, true)} fill="#dde2d0" />
        ))}
        {bg.roads?.map((p, i) => (
          <path
            key={i}
            d={path(p)}
            fill="none"
            stroke="#fbfaf7"
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {bg.rivers?.map((p, i) => (
          <path
            key={i}
            d={path(p)}
            fill="none"
            stroke="#c9dadd"
            strokeWidth={Math.max(6, 70 / mPerPx)}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {segs.map((sg, i) => {
          const a = getPlace(sg.from)!,
            c = getPlace(sg.to)!;
          const dd = arc(a, c, sg.mode === "ferry" ? -0.16 : 0.1);
          const st =
            sg.mode === "ferry"
              ? { stroke: "#2e6f7d", dash: "7 6", w: 2.5 }
              : sg.mode === "walk"
                ? { stroke: "#161514", dash: "0.5 6", w: 2.6 }
                : { stroke: "#161514", dash: undefined, w: 2.2 };
          const mid = `mk-${key}-${i}`;
          return (
            <g key={`${key}-${i}`}>
              <mask id={mid} maskUnits="userSpaceOnUse">
                <motion.path
                  d={dd}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={14}
                  strokeLinecap="round"
                  initial={{ pathLength: reduce ? 1 : 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{
                    duration: 0.7,
                    delay: 0.1 + Math.min(i * 0.09, 0.8),
                    ease: [0.4, 0, 0.2, 1],
                  }}
                />
              </mask>
              <path
                d={dd}
                fill="none"
                stroke={st.stroke}
                strokeWidth={st.w}
                strokeDasharray={st.dash}
                strokeLinecap="round"
                mask={`url(#${mid})`}
                data-mode={sg.mode}
                opacity={sg.mode === "walk" ? 0.7 : 0.85}
              />
              {sg.mode === "ferry" && (
                <circle r="4.5" fill="#2e6f7d" stroke="#fbfaf7" strokeWidth="2">
                  {!reduce && (
                    <animateMotion
                      dur="6s"
                      repeatCount="indefinite"
                      path={dd}
                    />
                  )}
                </circle>
              )}
            </g>
          );
        })}
        {pins
          .filter((p) => !p.edge && Math.hypot(p.px - p.tx, p.py - p.ty) > 3)
          .map((p) => (
            <g key={`ld-${p.pl.id}`}>
              <line
                x1={p.tx}
                y1={p.ty}
                x2={p.px}
                y2={p.py}
                stroke="#161514"
                strokeWidth={1}
                opacity={0.45}
              />
              <circle cx={p.tx} cy={p.ty} r={2.5} fill="#161514" />
            </g>
          ))}
      </svg>

      {bg.labels.map((l) => (
        <span
          key={l.ja}
          aria-hidden
          className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[11.5px] tracking-[0.08em] ${
            l.water ? "text-[#6d8f97]" : "text-ink-3"
          }`}
          style={{ left: x(l.at[1]), top: y(l.at[0]) }}
        >
          {lang === "ja" ? l.ja : l.ko}
        </span>
      ))}

      {pins.map(({ pl, px, py, edge }) => {
        const num = numbers.get(pl.id);
        const isHotel = pl.id === "hotel";
        const on = selected === pl.id;
        const minor = !num && !isHotel;
        return (
          <button
            key={pl.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(on ? null : pl.id);
            }}
            className="absolute z-10 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
            style={{ left: px, top: py }}
            aria-label={`${num ? `${num}. ` : ""}${tx(pl.name)}`}
            aria-pressed={on}
            data-testid={`pin-${pl.id}`}
          >
            <span
              className={`font-latin flex items-center justify-center rounded-full text-[12px] font-semibold transition-transform duration-200 ${
                minor
                  ? "h-2.5 w-2.5 bg-vermilion ring-2 ring-[#ebe7df]"
                  : "h-[22px] w-[22px] ring-2 ring-[#fbfaf7]"
              } ${isHotel ? "bg-hotel text-white" : num ? (on ? "bg-vermilion text-white" : "bg-ink-1 text-white") : ""} ${
                on ? "scale-125 shadow-[0_4px_12px_rgba(0,0,0,.25)]" : ""
              }`}
            >
              {isHotel ? "H" : (num ?? "")}
            </span>
            {edge && (
              <span
                className={`pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-surface/90 px-2 py-0.5 text-[11.5px] font-medium text-ink-2 ${
                  px > size.w / 2 ? "right-full" : "left-full"
                }`}
              >
                {tx(pl.name)
                  .replace(/[（(].*?[）)]/g, "")
                  .trim()}{" "}
                →
              </span>
            )}
          </button>
        );
      })}

      {/* 方位・縮尺 */}
      {!preview && (
        <>
          <div
            className="pointer-events-none absolute right-3 top-3 flex flex-col items-center text-ink-3"
            aria-hidden
          >
            <svg width="10" height="14" viewBox="0 0 10 14">
              <path d="M5 0 10 14 5 10 0 14Z" fill="currentColor" />
            </svg>
            <span className="font-latin text-[12px] font-semibold">N</span>
          </div>
          <div
            className="pointer-events-none absolute bottom-3 right-3 flex flex-col items-end gap-0.5 text-[11.5px] text-ink-3"
            aria-hidden
          >
            <span
              className="block h-1 border-x border-b border-ink-3"
              style={{ width: scaleM / mPerPx }}
            />
            <span className="font-latin">
              {scaleM >= 1000 ? `${scaleM / 1000} km` : `${scaleM} m`}
            </span>
          </div>
        </>
      )}
      {showNote && view === "miyajima" && (
        <p className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-surface/85 px-2.5 py-1 text-[11.5px] text-ink-2">
          ↗ {t.map.toCity}
        </p>
      )}

      {/* 選択中の地点 */}
      <AnimatePresence>
        {sel && (
          <motion.div
            key={sel.id}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: 8 }}
            transition={{ duration: 0.22 }}
            className="absolute inset-x-3 bottom-3 z-20"
          >
            <button
              type="button"
              onClick={() => onOpen(sel.id)}
              className="press flex w-full items-center gap-3 rounded-2xl bg-surface p-3 text-left shadow-[0_10px_30px_-10px_rgba(0,0,0,.3)]"
              data-testid="map-callout"
            >
              <span
                className={`font-latin flex h-7 w-7 flex-none items-center justify-center rounded-full text-[12px] font-semibold text-white ${
                  sel.id === "hotel" ? "bg-hotel" : "bg-vermilion"
                }`}
              >
                {sel.id === "hotel" ? "H" : (numbers.get(sel.id) ?? "·")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] font-semibold">
                  {tx(sel.name)}
                </span>
              </span>
              <IconArrow className="h-4 w-4 flex-none text-ink-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
