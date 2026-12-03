"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useMemo, useRef } from "react";
import { distanceM, getPlace, PLACES, type MapView, type Place } from "@/data/places";
import { DAYS, type RouteSegment } from "@/data/trip";
import { useStory } from "@/i18n/story";
import Reveal from "./Reveal";

/**
 * オリジナルの SVG 地図（概略図）。
 * 座標は実際の緯度経度を平面に投影しているので位置関係は正しいが、川や道は簡略化している。
 * 地図タイルや API キーが不要で、オフラインでも表示できる。
 */

type LatLon = [number, number];
type ViewDef = {
  bounds: { n: number; s: number; w: number; e: number };
  water: LatLon[][]; // 川（線）
  land?: LatLon[][]; // 陸地（宮島用の面）
  roads?: LatLon[][];
  parks?: LatLon[][];
  labels: { at: LatLon; ja: string; ko: string; kind: "water" | "area" }[];
};

const VIEWS: Record<MapView, ViewDef> = {
  city: {
    bounds: { n: 34.4072, s: 34.3852, w: 132.4425, e: 132.4835 },
    water: [
      // 本川（太田川）
      [[34.4075, 132.4518], [34.4005, 132.4513], [34.3965, 132.4517], [34.3925, 132.4502], [34.388, 132.4492], [34.384, 132.4488]],
      // 元安川
      [[34.3968, 132.4522], [34.3955, 132.4537], [34.3925, 132.4542], [34.3885, 132.4548], [34.384, 132.4556]],
      // 京橋川
      [[34.4075, 132.4688], [34.4035, 132.4693], [34.3995, 132.4699], [34.3955, 132.4712], [34.3915, 132.4719], [34.3875, 132.4716], [34.384, 132.4712]],
      // 猿猴川
      [[34.4002, 132.4705], [34.3985, 132.4745], [34.3968, 132.4785], [34.3945, 132.4810]],
    ],
    roads: [
      // 平和大通り
      [[34.3893, 132.4485], [34.3895, 132.4560], [34.3897, 132.4650], [34.3899, 132.4740]],
      // 相生通り（路面電車）
      [[34.3957, 132.4485], [34.3953, 132.4560], [34.3942, 132.4640], [34.3936, 132.4690], [34.3955, 132.4735], [34.3975, 132.4755]],
    ],
    parks: [
      // 平和記念公園
      [[34.3958, 132.4520], [34.3955, 132.4537], [34.3905, 132.4546], [34.3893, 132.4530], [34.3893, 132.4505], [34.3925, 132.4503]],
      // 広島城のお堀
      [[34.4048, 132.4570], [34.4048, 132.4618], [34.4005, 132.4618], [34.4005, 132.4570]],
    ],
    labels: [
      { at: [34.3862, 132.4507], ja: "本川", ko: "혼카와", kind: "water" },
      { at: [34.3862, 132.4572], ja: "元安川", ko: "모토야스강", kind: "water" },
      { at: [34.3862, 132.4738], ja: "京橋川", ko: "교바시강", kind: "water" },
      { at: [34.3883, 132.4655], ja: "平和大通り", ko: "평화대로", kind: "area" },
    ],
  },
  miyajima: {
    bounds: { n: 34.3138, s: 34.2928, w: 132.2995, e: 132.3345 },
    water: [],
    land: [
      // 本土（宮島口側）
      [[34.33, 132.28], [34.318, 132.2955], [34.3135, 132.2995], [34.311, 132.3045], [34.3125, 132.311], [34.316, 132.318], [34.32, 132.326], [34.324, 132.332], [34.33, 132.34]],
      // 宮島
      [[34.28, 132.28], [34.2975, 132.28], [34.2985, 132.31], [34.2975, 132.315], [34.2968, 132.3175], [34.295, 132.319], [34.2985, 132.3205], [34.301, 132.3215], [34.303, 132.3235], [34.3025, 132.327], [34.3, 132.33], [34.297, 132.334], [34.28, 132.34]],
    ],
    labels: [
      { at: [34.3068, 132.3125], ja: "大野瀬戸", ko: "오노 해협", kind: "water" },
      { at: [34.2948, 132.3095], ja: "宮島（厳島）", ko: "미야지마 (이쓰쿠시마)", kind: "area" },
    ],
  },
};

/** ラベルの置き場所（近い地点どうしが重ならないように） */
const LABEL_SIDE: Record<string, "l" | "r" | "t" | "b"> = {
  hotel: "r",
  station: "t",
  dome: "t",
  "peace-park": "l",
  museum: "b",
  castle: "t",
  hondori: "b",
  nagarekawa: "b",
  dreamination: "b",
  shukkeien: "l",
  miyajimaguchi: "t",
  "miyajima-pier": "r",
  deer: "l",
  omotesando: "r",
  machiya: "r",
  itsukushima: "b",
  otorii: "l",
};

const W = 1000;

function useProjection(view: MapView) {
  return useMemo(() => {
    const b = VIEWS[view].bounds;
    const k = Math.cos((((b.n + b.s) / 2) * Math.PI) / 180);
    const H = Math.round((W * (b.n - b.s)) / ((b.e - b.w) * k));
    const x = (lon: number) => ((lon - b.w) / (b.e - b.w)) * W;
    const y = (lat: number) => ((b.n - lat) / (b.n - b.s)) * H;
    const metersPerUnit = ((b.e - b.w) * k * 111_320) / W;
    return { H, x, y, metersPerUnit };
  }, [view]);
}

const toPath = (pts: LatLon[], p: ReturnType<typeof useProjection>, close = false) =>
  pts.map(([la, lo], i) => `${i ? "L" : "M"}${p.x(lo).toFixed(1)} ${p.y(la).toFixed(1)}`).join(" ") + (close ? " Z" : "");

/** 2地点をゆるい弧でつなぐ */
function arc(a: Place, b: Place, p: ReturnType<typeof useProjection>, bend = 0.12) {
  const x1 = p.x(a.lon), y1 = p.y(a.lat), x2 = p.x(b.lon), y2 = p.y(b.lat);
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const dx = x2 - x1, dy = y2 - y1;
  const cx = mx - dy * bend, cy = my + dx * bend;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export type MapFilter = 0 | 1 | 2 | 3; // 0 = ALL

type Props = {
  view: MapView;
  filter: MapFilter;
  onView: (v: MapView) => void;
  onFilter: (f: MapFilter) => void;
  onPlace: (placeId: string) => void;
};

export default function TripMap({ view, filter, onView, onFilter, onPlace }: Props) {
  const { s, lang, tx } = useStory();
  const p = useProjection(view);
  const def = VIEWS[view];
  const reduce = useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const inView = useInView(boxRef, { once: true, margin: "0px 0px -15% 0px" });

  const segments: (RouteSegment & { day: number })[] = useMemo(() => {
    // ALL のときは地点だけ（線が重なりすぎないように）
    const days = filter === 0 ? [] : [DAYS[filter - 1]];
    return days.flatMap((d) => d.route.map((r) => ({ ...r, day: d.index + 1 })));
  }, [filter]);

  const placeIds = useMemo(() => {
    if (filter === 0) return new Set(PLACES.map((pl) => pl.id));
    const d = DAYS[filter - 1];
    const ids = new Set<string>(["hotel"]);
    d.periods.forEach((per) => per.items.forEach((it) => it.placeId && ids.add(it.placeId)));
    d.route.forEach((r) => (ids.add(r.from), ids.add(r.to)));
    if (filter === 2) ids.add("otorii");
    return ids;
  }, [filter]);

  const places = PLACES.filter((pl) => pl.view === view && placeIds.has(pl.id));
  const visibleSegs = segments.filter((sg) => getPlace(sg.from)?.view === view && getPlace(sg.to)?.view === view);
  const hotel = getPlace("hotel")!;
  const scaleUnits = 500 / p.metersPerUnit;

  const choose = (f: MapFilter) => {
    onFilter(f);
    // 1日目・3日目は市内だけ。2日目は今の表示を保つ
    if ((f === 1 || f === 3) && view !== "city") onView("city");
  };

  const animKey = `${view}-${filter}`;
  const draw = !reduce && inView;

  return (
    <section id="map" className="bg-night px-6 pb-24 pt-24 text-paper sm:px-12" aria-labelledby="map-title" data-dark="true">
      <div className="mx-auto max-w-3xl">
        <Reveal>
          <p className="font-latin text-[11px] tracking-[0.42em] text-white/55" data-anchor>
            {s.map.label}
          </p>
          <h2 id="map-title" className="font-display mt-4 text-[clamp(28px,7vw,44px)]">
            {s.map.title}
          </h2>
          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-white/70">{s.map.lead}</p>
        </Reveal>

        {/* 切り替え */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label={s.map.label} className="flex rounded-full bg-white/8 p-1">
            {(["city", "miyajima"] as const).map((v) => (
              <button
                key={v}
                role="tab"
                type="button"
                aria-selected={view === v}
                onClick={() => onView(v)}
                className={`min-h-10 rounded-full px-4 text-[13px] font-medium transition-colors ${
                  view === v ? "bg-paper text-night" : "text-white/75"
                }`}
                data-testid={`map-view-${v}`}
              >
                {s.map[v]}
              </button>
            ))}
          </div>
          <div className="flex gap-1" role="group" aria-label="DAY">
            {([0, 1, 2, 3] as const).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => choose(f)}
                className={`font-latin min-h-10 min-w-11 rounded-full border px-3 text-[12px] tracking-[0.12em] transition-colors ${
                  filter === f ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-white/20 text-white/75"
                }`}
                data-testid={`map-day-${f}`}
              >
                {f === 0 ? s.map.all : `D${f}`}
              </button>
            ))}
          </div>
        </div>

        {/* 地図本体 */}
        <div
          ref={boxRef}
          className="relative mt-5 overflow-hidden rounded-[22px] bg-[#1c1916] ring-1 ring-white/10"
          style={{ aspectRatio: `${W} / ${p.H}` }}
          data-testid="trip-map"
          data-view={view}
        >
          <svg viewBox={`0 0 ${W} ${p.H}`} className="absolute inset-0 h-full w-full" aria-hidden>
            <defs>
              <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                <path d="M50 0H0V50" fill="none" stroke="rgba(255,255,255,.035)" strokeWidth="1" />
              </pattern>
            </defs>
            {view === "miyajima" ? (
              <>
                <rect width={W} height={p.H} fill="#13283a" />
                {def.land!.map((poly, i) => (
                  <path key={i} d={toPath(poly, p, true)} fill="#24211d" stroke="rgba(255,255,255,.16)" strokeWidth="1.5" />
                ))}
              </>
            ) : (
              <rect width={W} height={p.H} fill="#1f1c19" />
            )}
            <rect width={W} height={p.H} fill="url(#grid)" />
            {def.parks?.map((poly, i) => (
              <path key={i} d={toPath(poly, p, true)} fill="rgba(116,132,106,.22)" stroke="rgba(116,132,106,.35)" strokeWidth="1" />
            ))}
            {def.water.map((line, i) => (
              <path key={i} d={toPath(line, p)} fill="none" stroke="#2d4b5c" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
            ))}
            {def.roads?.map((line, i) => (
              <path key={i} d={toPath(line, p)} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="4" strokeLinecap="round" />
            ))}

            {/* ルート */}
            {visibleSegs.map((sg, i) => {
              const a = getPlace(sg.from)!, b = getPlace(sg.to)!;
              const d = arc(a, b, p, sg.mode === "ferry" ? -0.18 : 0.12);
              const style =
                sg.mode === "ferry"
                  ? { stroke: "#7fc4d8", dash: "14 10", w: 5 }
                  : sg.mode === "walk"
                    ? { stroke: "rgba(245,239,230,.85)", dash: "2 11", w: 5 }
                    : { stroke: "var(--accent)", dash: undefined, w: 5 };
              const mid = `m-${animKey}-${i}`;
              return (
                <g key={`${animKey}-${i}`}>
                  <mask id={mid} maskUnits="userSpaceOnUse">
                    <motion.path
                      d={d}
                      fill="none"
                      stroke="#fff"
                      strokeWidth={24}
                      strokeLinecap="round"
                      initial={{ pathLength: reduce ? 1 : 0 }}
                      animate={{ pathLength: draw || reduce ? 1 : 0 }}
                      transition={{ duration: 1.1, delay: 0.25 + Math.min(i * 0.14, 1.6), ease: [0.4, 0, 0.2, 1] }}
                    />
                  </mask>
                  <path
                    d={d}
                    fill="none"
                    stroke={style.stroke}
                    strokeWidth={style.w}
                    strokeDasharray={style.dash}
                    strokeLinecap="round"
                    mask={`url(#${mid})`}
                    data-mode={sg.mode}
                  />
                  {sg.mode === "ferry" && (
                    <g>
                      <circle r="11" fill="#7fc4d8" stroke="#13283a" strokeWidth="3">
                        {!reduce && <animateMotion dur="7s" repeatCount="indefinite" path={d} />}
                      </circle>
                    </g>
                  )}
                </g>
              );
            })}

            {/* 方位と縮尺 */}
            <g transform={`translate(${W - 52} 56)`} fill="rgba(255,255,255,.6)">
              <path d="M0 -26 L9 6 L0 0 L-9 6 Z" />
              <text y="30" textAnchor="middle" fontSize="20" fontFamily="serif">
                N
              </text>
            </g>
          </svg>

          {/* 地名（HTMLで重ねて、画面幅に関係なく読める大きさに） */}
          {def.labels.map((l) => (
            <span
              key={l.ja}
              aria-hidden
              className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[10px] tracking-[0.12em] ${
                l.kind === "water" ? "font-latin italic text-[#8fb4c6]/80" : "text-white/35"
              }`}
              style={{ left: `${(p.x(l.at[1]) / W) * 100}%`, top: `${(p.y(l.at[0]) / p.H) * 100}%` }}
            >
              {lang === "ja" ? l.ja : l.ko}
            </span>
          ))}

          {/* 地点 */}
          {places.map((pl, i) => {
            const isHotel = pl.kind === "hotel";
            const side = LABEL_SIDE[pl.id] ?? "r";
            return (
              <motion.button
                key={`${animKey}-${pl.id}`}
                type="button"
                onClick={() => onPlace(pl.id)}
                className="group absolute z-10 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                style={{ left: `${(p.x(pl.lon) / W) * 100}%`, top: `${(p.y(pl.lat) / p.H) * 100}%` }}
                initial={reduce ? false : { opacity: 0, scale: 0.6 }}
                animate={draw || reduce ? { opacity: 1, scale: 1 } : undefined}
                transition={{ duration: 0.5, delay: 0.1 + i * 0.05 }}
                aria-label={tx(pl.name)}
                data-testid={`pin-${pl.id}`}
              >
                <span
                  className={`block rounded-full ring-2 transition-transform group-hover:scale-125 ${
                    isHotel
                      ? "h-4 w-4 bg-gold ring-night"
                      : pl.kind === "food"
                        ? "h-3 w-3 bg-[#e9a25f] ring-night"
                        : pl.kind === "transit"
                          ? "h-3 w-3 bg-paper ring-night"
                          : "h-3 w-3 bg-[var(--accent)] ring-night"
                  }`}
                />
                {isHotel && <span className="absolute h-8 w-8 animate-ping rounded-full bg-gold/30 motion-reduce:animate-none" />}
                <span
                  className={`pointer-events-none absolute whitespace-nowrap rounded px-1 text-[10.5px] font-medium leading-tight text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9)] ${
                    side === "r"
                      ? "left-[calc(100%-4px)] top-1/2 -translate-y-1/2"
                      : side === "l"
                        ? "right-[calc(100%-4px)] top-1/2 -translate-y-1/2"
                        : side === "t"
                          ? "bottom-[calc(100%-6px)] left-1/2 -translate-x-1/2"
                          : "left-1/2 top-[calc(100%-6px)] -translate-x-1/2"
                  } ${isHotel ? "text-gold" : ""}`}
                >
                  {isHotel ? s.map.hotel : shortName(tx(pl.name))}
                </span>
              </motion.button>
            );
          })}

          {/* 縮尺 */}
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col items-start gap-1 text-[10px] text-white/55">
            <span className="block h-1 border-x border-b border-white/50" style={{ width: `${(scaleUnits / W) * 100}%`, minWidth: 24 }} />
            <span className="font-latin">500 m</span>
          </div>
          {view === "miyajima" && (
            <p className="pointer-events-none absolute right-3 top-3 max-w-[55%] rounded-full bg-black/35 px-3 py-1 text-right text-[10.5px] text-white/80">
              ↗ {s.map.toHiroshima}
            </p>
          )}
        </div>

        {/* 凡例と注記 */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-white/70">
          <Legend kind="tram" label={s.map.legendTram} />
          <Legend kind="walk" label={s.map.legendWalk} />
          <Legend kind="ferry" label={s.map.legendFerry} />
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-gold" />
            {s.map.hotel}
          </span>
        </div>
        <p className="mt-3 text-[11.5px] leading-relaxed text-white/50" data-testid="map-note">
          ※ {s.map.note}
        </p>

        {/* 地点リスト（地図が小さくても選べるように） */}
        <h3 className="font-latin mt-10 text-[11px] tracking-[0.42em] text-white/55">{s.map.stops}</h3>
        <ul className="mt-3 divide-y divide-white/10 border-y border-white/10" data-testid="map-stops">
          {places.map((pl) => {
            const d = pl.id === "hotel" || pl.view !== "city" ? null : distanceM(hotel, pl);
            return (
              <li key={pl.id}>
                <button
                  type="button"
                  onClick={() => onPlace(pl.id)}
                  className="flex min-h-12 w-full items-center gap-3 py-2 text-left"
                >
                  <span
                    className={`h-2 w-2 flex-none rounded-full ${
                      pl.kind === "hotel" ? "bg-gold" : pl.kind === "food" ? "bg-[#e9a25f]" : pl.kind === "transit" ? "bg-paper" : "bg-[var(--accent)]"
                    }`}
                  />
                  <span className="flex-1 text-[14px]">{tx(pl.name)}</span>
                  {d !== null && (
                    <span className="text-[11.5px] text-white/50">
                      {s.map.fromHotel(d < 1000 ? `${Math.round(d / 50) * 50}m` : `${(d / 1000).toFixed(1)}km`)}
                    </span>
                  )}
                  <span aria-hidden className="text-white/40">
                    →
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** 地図上ではかっこ書きを省いて短く */
const shortName = (n: string) => n.replace(/[（(].*?[）)]/g, "").trim();

function Legend({ kind, label }: { kind: "tram" | "walk" | "ferry"; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <svg width="28" height="6" aria-hidden>
        <line
          x1="2"
          y1="3"
          x2="26"
          y2="3"
          strokeWidth="3"
          strokeLinecap="round"
          stroke={kind === "ferry" ? "#7fc4d8" : kind === "walk" ? "rgba(245,239,230,.85)" : "var(--accent)"}
          strokeDasharray={kind === "ferry" ? "6 4" : kind === "walk" ? "1 5" : undefined}
        />
      </svg>
      {label}
    </span>
  );
}
