"use client";

import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { isExactPoint, TIDE_DATE, TIDE_DAYS, TIDE_SOURCE, tideAt, tideCurve } from "@/data/tide";
import { useApp } from "@/i18n/app";
import { minToHm } from "@/lib/time";

/** 潮位 cm → イラストの水面の y（概念図。上ほど潮位が高い） */
const waterY = (cm: number) => 181 - (cm - 28) * 0.17;
/** 海底（横から見た断面）：左の社殿側が浅く、右の沖が深い */
const seabedY = (x: number) => 147 + (x / 360) * 46;

// 時刻ごとの空の色（装飾。数値は表示しない）
const SKY: [number, string, string][] = [
  [0, "#1b2433", "#2b3a4c"],
  [300, "#1f2a3b", "#36465a"],
  [420, "#8a9bb0", "#e7cdb4"],
  [540, "#c9dbe2", "#eef1ee"],
  [900, "#c6d9e1", "#eef0ea"],
  [990, "#d8b9a5", "#f1dcc6"],
  [1050, "#5d6a86", "#c9a08f"],
  [1140, "#25304a", "#3d4a63"],
  [1440, "#1b2433", "#2b3a4c"],
];
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) =>
  `rgb(${hex(a)
    .map((v, i) => Math.round(v + (hex(b)[i] - v) * t))
    .join(",")})`;
function skyAt(min: number): [string, string, number] {
  let i = 0;
  while (i < SKY.length - 2 && min > SKY[i + 1][0]) i++;
  const [m0, a0, b0] = SKY[i];
  const [m1, a1, b1] = SKY[i + 1];
  const t = Math.min(1, Math.max(0, (min - m0) / (m1 - m0)));
  // 夜の暗さ（0〜1）：山や鳥居の色を少し沈める
  const night = min < 360 || min > 1110 ? 1 : min < 450 ? 1 - (min - 360) / 90 : min > 1020 ? (min - 1020) / 90 : 0;
  return [mix(a0, a1, t), mix(b0, b1, t), night];
}

export default function TideView({ liveMinute }: { liveMinute: number | null }) {
  const { t, tx } = useApp();
  const reduce = useReducedMotion();
  const day = TIDE_DAYS[TIDE_DATE];
  const pts = useMemo(() => tideCurve(TIDE_DATE), []);
  const [minute, setMinute] = useState(liveMinute ?? 600);
  const [following, setFollowing] = useState(liveMinute !== null);
  const level = tideAt(minute, pts);
  const exact = isExactPoint(minute);
  const rising = tideAt(Math.min(1440, minute + 5), pts) > level;

  // 当日は、操作していなければ現在時刻に追従
  useEffect(() => {
    if (following && liveMinute !== null) setMinute(liveMinute);
  }, [following, liveMinute]);

  const choose = (m: number) => {
    setFollowing(false);
    setMinute(Math.max(0, Math.min(1439, Math.round(m))));
  };

  const nextHigh = day.events.find((e) => e.kind === "high" && e.min > minute);
  const nextLow = day.events.find((e) => e.kind === "low" && e.min > minute);

  return (
    <div data-testid="tide-view">
      <TideScene minute={minute} level={level} reduce={!!reduce} />

      {/* 選択中の時刻と潮位 */}
      <div className="mt-4 flex items-end justify-between gap-3 px-0.5" aria-live="polite">
        <div>
          <p className="text-[12.5px] text-ink-3">
            {following && liveMinute !== null ? t.tide.now : t.tide.slider} · {t.tide.date}
          </p>
          <p className="font-latin text-[40px] font-semibold leading-none tracking-[-0.04em]" data-testid="tide-time">
            {minToHm(minute)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[12.5px] text-ink-3">
            <span className={`mr-1 rounded-full px-1.5 py-px text-[12px] font-semibold ${exact ? "bg-sea-2 text-white" : "bg-ink-1/[0.07] text-ink-2"}`}>
              {exact ? t.tide.predicted : t.tide.estimate}
            </span>
            {rising ? `↑ ${t.tide.rising}` : `↓ ${t.tide.falling}`}
          </p>
          <p className="font-latin text-[40px] font-semibold leading-none tracking-[-0.04em]" data-testid="tide-level">
            {Math.round(level)}
            <span className="ml-1 text-[15px] font-medium tracking-normal text-ink-2">cm</span>
          </p>
        </div>
      </div>

      <TideGraph minute={minute} onMinute={choose} pts={pts} liveMinute={liveMinute} />

      <label className="mt-1 block">
        <span className="sr-only">{t.tide.slider}</span>
        <input
          type="range"
          min={0}
          max={1439}
          step={5}
          value={minute}
          onChange={(e) => choose(Number(e.target.value))}
          aria-valuetext={`${minToHm(minute)} ${Math.round(level)}cm`}
          className="tide-range w-full"
          data-testid="tide-slider"
        />
      </label>

      {/* 満潮・干潮へ移動 */}
      <div className="mt-3 grid grid-cols-4 gap-1.5" data-testid="tide-events">
        {day.events.map((e) => {
          const active = minute === e.min;
          return (
            <button
              key={e.min}
              type="button"
              onClick={() => choose(e.min)}
              aria-pressed={active}
              className={`press rounded-2xl px-2 py-2 text-left ${active ? "bg-ink-1 text-white" : "bg-ink-1/[0.05]"}`}
              data-event={e.kind}
            >
              <span className={`block text-[11.5px] ${active ? "text-white/70" : "text-ink-3"}`}>{e.kind === "high" ? t.tide.high : t.tide.low}</span>
              <span className="font-latin block text-[15px] font-semibold leading-tight">{minToHm(e.min)}</span>
              <span className={`font-latin block text-[12px] ${active ? "text-white/80" : "text-ink-2"}`}>{e.cm} cm</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-2">
        {nextHigh && (
          <span>
            {t.tide.nextHigh} <span className="font-latin font-semibold text-ink-1">{minToHm(nextHigh.min)}</span>
          </span>
        )}
        {nextLow && (
          <span>
            {t.tide.nextLow} <span className="font-latin font-semibold text-ink-1">{minToHm(nextLow.min)}</span>
          </span>
        )}
        {liveMinute !== null && !following && (
          <button
            type="button"
            onClick={() => {
              setFollowing(true);
              setMinute(liveMinute);
            }}
            className="press ml-auto rounded-full bg-vermilion px-3 py-1 text-[12px] font-semibold text-white"
            data-testid="tide-now"
          >
            {t.tide.nowTime}
          </button>
        )}
      </div>

      <ul className="mt-5 space-y-2 border-t border-hair pt-4 text-[13px] leading-relaxed text-ink-2">
        {t.tide.tips.map((tip, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-[9px] h-1 w-1 flex-none rounded-full bg-ink-3" />
            <span>{tip}</span>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-[12px] leading-relaxed text-ink-3" data-testid="tide-source">
        {t.tide.illustration} {t.tide.source(tx(TIDE_SOURCE.station.name))}{" "}
        <a href={TIDE_SOURCE.pageUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
          {tx(TIDE_SOURCE.publisher)}
        </a>{" "}
        · {t.tide.retrieved(TIDE_SOURCE.retrieved)}
      </p>
    </div>
  );
}

/** 横から見た断面の概念図：山・社殿・大鳥居・水面 */
function TideScene({ minute, level, reduce }: { minute: number; level: number; reduce: boolean }) {
  const id = useId().replace(/:/g, "");
  const [skyTop, skyBottom, night] = skyAt(minute);
  const y = useMotionValue(waterY(level));
  useEffect(() => {
    const target = waterY(level);
    if (reduce) {
      y.set(target);
      return;
    }
    const c = animate(y, target, { type: "spring", stiffness: 140, damping: 24 });
    return () => c.stop();
  }, [level, reduce, y]);

  const seabed = `M0 ${seabedY(0)} ${Array.from({ length: 13 }, (_, i) => `L${i * 30} ${seabedY(i * 30) + (i % 2 ? 0.8 : -0.4)}`).join(" ")} L360 ${seabedY(360)} L360 200 L0 200Z`;
  const ink = (light: string, dark: string) => mix(light, dark, night);

  // 鳥居（主柱の根元 x=196/236）
  const ox = 216;
  const foot = seabedY(ox);

  return (
    <div className="relative overflow-hidden rounded-[22px]" data-testid="tide-scene">
      <svg viewBox="0 0 360 200" className="block h-auto w-full" role="img" aria-label="Itsukushima otorii — tide level illustration">
        <defs>
          <linearGradient id={`${id}sky`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={skyTop} />
            <stop offset="1" stopColor={skyBottom} />
          </linearGradient>
          <linearGradient id={`${id}sea`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={ink("#6f9ea6", "#2d4a57")} stopOpacity="0.86" />
            <stop offset="1" stopColor={ink("#2f6672", "#162b36")} stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id={`${id}sand`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={ink("#d8cbb0", "#5d584c")} />
            <stop offset="1" stopColor={ink("#c4b597", "#4a463d")} />
          </linearGradient>
        </defs>

        <rect width="360" height="200" fill={`url(#${id}sky)`} />

        {/* 弥山の稜線（2層） */}
        <path
          d="M0 118 C 30 92, 52 58, 88 46 C 112 38, 128 52, 146 64 C 170 80, 196 72, 226 86 C 262 102, 300 98, 360 112 L360 200 L0 200Z"
          fill={ink("#a4b3b4", "#2c3846")}
        />
        <path
          d="M0 132 C 26 118, 48 100, 74 98 C 104 96, 118 112, 150 116 C 190 122, 230 112, 270 120 C 310 128, 336 124, 360 130 L360 200 L0 200Z"
          fill={ink("#7f9592", "#223040")}
        />

        {/* 社殿（左・海の上に建つ回廊） */}
        <g>
          {[8, 22, 36, 50, 64, 78].map((x) => (
            <rect key={x} x={x} y={127} width={2.4} height={seabedY(x) - 127 + 2} fill={ink("#b2402f", "#6a2c26")} />
          ))}
          <rect x={2} y={125} width={86} height={3.5} fill={ink("#7a3a2e", "#3e2522")} />
          <rect x={4} y={113} width={2} height={12} fill={ink("#c4412f", "#6a2c26")} />
          <rect x={44} y={113} width={2} height={12} fill={ink("#c4412f", "#6a2c26")} />
          <rect x={84} y={113} width={2} height={12} fill={ink("#c4412f", "#6a2c26")} />
          <path d="M-2 114 L 46 104 L 94 114 L 90 116 L 46 108 L 2 116Z" fill={ink("#4f5a57", "#1f2829")} />
        </g>

        {/* 大鳥居（両部鳥居：主柱＋前後の控柱） */}
        <g>
          {[-30, -12, 12, 30].map((dx) => (
            <rect key={dx} x={ox + dx - 2} y={foot - 30} width={4} height={32} fill={ink("#a83a2a", "#5e2620")} />
          ))}
          <rect x={ox - 30} y={foot - 25} width={60} height={2.6} fill={ink("#a83a2a", "#5e2620")} />
          <rect x={ox - 23} y={foot - 98} width={6.5} height={100} fill={ink("#c4412f", "#6a2c26")} />
          <rect x={ox + 16.5} y={foot - 98} width={6.5} height={100} fill={ink("#c4412f", "#6a2c26")} />
          <rect x={ox - 36} y={foot - 80} width={72} height={4.5} fill={ink("#c4412f", "#6a2c26")} />
          <rect x={ox - 2} y={foot - 91} width={4} height={11} fill={ink("#c4412f", "#6a2c26")} />
          <path
            d={`M${ox - 44} ${foot - 99} Q ${ox} ${foot - 95} ${ox + 44} ${foot - 99} L ${ox + 42} ${foot - 94} Q ${ox} ${foot - 90} ${ox - 42} ${foot - 94}Z`}
            fill={ink("#c4412f", "#6a2c26")}
          />
          <path
            d={`M${ox - 47} ${foot - 104} Q ${ox} ${foot - 99} ${ox + 47} ${foot - 104} L ${ox + 45} ${foot - 99} Q ${ox} ${foot - 95} ${ox - 45} ${foot - 99}Z`}
            fill={ink("#2a2624", "#111")}
          />
        </g>

        {/* 水（半透明で、沈んだ柱が透けて見える） */}
        <motion.g style={{ y }}>
          <rect x="-10" y="0" width="380" height="220" fill={`url(#${id}sea)`} />
          <g className={reduce ? undefined : "tide-wave"}>
            <path
              d={`M-60 0 ${"q 15 -2.2 30 0 t 30 0 ".repeat(8)}`}
              fill="none"
              stroke="rgba(255,255,255,.55)"
              strokeWidth="1.2"
            />
          </g>
        </motion.g>

        {/* 海底（断面）は水の手前 */}
        <path d={seabed} fill={`url(#${id}sand)`} />
        <path d={`M0 ${seabedY(0)} L360 ${seabedY(360)}`} stroke="rgba(0,0,0,.06)" strokeWidth="1" />
      </svg>
    </div>
  );
}

/** 1日の潮位グラフ（ドラッグで時刻を選べる） */
function TideGraph({
  minute,
  onMinute,
  pts,
  liveMinute,
}: {
  minute: number;
  onMinute: (m: number) => void;
  pts: ReturnType<typeof tideCurve>;
  liveMinute: number | null;
}) {
  const { t } = useApp();
  const W = 360;
  const H = 128;
  const top = 18;
  const bottom = 92;
  const lo = -10;
  const hi = 350;
  const X = (m: number) => (m / 1440) * W;
  const Y = (cm: number) => bottom - ((cm - lo) / (hi - lo)) * (bottom - top);
  const day = TIDE_DAYS[TIDE_DATE];
  const ref = useRef<SVGSVGElement>(null);

  const line = useMemo(() => {
    const s: string[] = [];
    for (let m = 0; m <= 1440; m += 10) s.push(`${m === 0 ? "M" : "L"}${X(m).toFixed(1)} ${Y(tideAt(m, pts)).toFixed(1)}`);
    return s.join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pts]);

  const pick = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const m = ((clientX - r.left) / r.width) * 1440;
    onMinute(Math.round(m / 5) * 5);
  };

  const level = tideAt(minute, pts);

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 block h-auto w-full touch-none select-none"
      onPointerDown={(e) => {
        (e.target as Element).setPointerCapture?.(e.pointerId);
        pick(e.clientX);
      }}
      onPointerMove={(e) => {
        if (e.buttons || e.pointerType === "touch") pick(e.clientX);
      }}
      data-testid="tide-graph"
      aria-hidden
    >
      {/* 目盛り */}
      {[0, 6, 12, 18, 24].map((h) => (
        <g key={h}>
          <line x1={X(h * 60)} x2={X(h * 60)} y1={top - 6} y2={bottom + 16} stroke="var(--color-hair)" strokeWidth="1" />
          <text
            x={Math.min(W - 2, Math.max(2, X(h * 60)))}
            y={H - 3}
            textAnchor={h === 0 ? "start" : h === 24 ? "end" : "middle"}
            className="font-latin"
            fontSize="10"
            fill="var(--color-ink-3)"
          >
            {h}:00
          </text>
        </g>
      ))}
      <line x1="0" x2={W} y1={bottom} y2={bottom} stroke="var(--color-hair)" />

      <path d={`${line} L${W} ${bottom} L0 ${bottom}Z`} fill="var(--color-sea-2)" opacity=".12" />
      <path d={line} fill="none" stroke="var(--color-sea-2)" strokeWidth="1.8" />

      {/* 毎時の予測値 */}
      {day.hourly.map((cm, h) => (
        <circle key={h} cx={X(h * 60)} cy={Y(cm)} r="1.3" fill="var(--color-sea-2)" opacity=".55" />
      ))}

      {/* 満潮・干潮 */}
      {day.events.map((e) => (
        <g key={e.min}>
          <circle cx={X(e.min)} cy={Y(e.cm)} r="2.6" fill="var(--color-surface)" stroke="var(--color-sea-2)" strokeWidth="1.4" />
          <text
            x={Math.min(W - 16, Math.max(16, X(e.min)))}
            y={e.kind === "high" ? Y(e.cm) - 7 : Y(e.cm) + 14}
            textAnchor="middle"
            fontSize="9.5"
            fill="var(--color-ink-2)"
          >
            {e.kind === "high" ? t.tide.high : t.tide.low}
          </text>
        </g>
      ))}

      {/* 現在時刻 */}
      {liveMinute !== null && (
        <line x1={X(liveMinute)} x2={X(liveMinute)} y1={top - 6} y2={bottom} stroke="var(--color-vermilion)" strokeDasharray="2 2" strokeWidth="1" />
      )}

      {/* 選択中 */}
      <line x1={X(minute)} x2={X(minute)} y1={top - 6} y2={bottom} stroke="var(--color-ink-1)" strokeWidth="1.2" />
      <circle cx={X(minute)} cy={Y(level)} r="5" fill="var(--color-ink-1)" stroke="var(--color-surface)" strokeWidth="2" data-testid="tide-cursor" />
    </svg>
  );
}

/** 小さな潮位カーブ（タイル用） */
export function TideSpark({ minute, className = "" }: { minute: number | null; className?: string }) {
  const pts = useMemo(() => tideCurve(TIDE_DATE), []);
  const W = 120;
  const H = 36;
  const X = (m: number) => (m / 1440) * W;
  const Y = (cm: number) => H - 3 - ((cm + 10) / 360) * (H - 6);
  let d = "";
  for (let m = 0; m <= 1440; m += 20) d += `${m === 0 ? "M" : "L"}${X(m).toFixed(1)} ${Y(tideAt(m, pts)).toFixed(1)} `;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden>
      <path d={`${d} L${W} ${H} L0 ${H}Z`} fill="currentColor" opacity=".14" />
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" />
      {minute !== null && <circle cx={X(minute)} cy={Y(tideAt(minute, pts))} r="3" fill="var(--color-vermilion)" stroke="white" strokeWidth="1.2" />}
    </svg>
  );
}
