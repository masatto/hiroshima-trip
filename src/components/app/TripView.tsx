"use client";

import { Fragment } from "react";
import { getPlace } from "@/data/places";
import { getSpot } from "@/data/spots";
import {
  dayStops,
  type PeriodId,
  type TripDay,
  type TripItem,
} from "@/data/trip";
import { useApp } from "@/i18n/app";
import { IconArrow, IconFerry, IconTram, IconWalk } from "./Icons";
import Photo from "./Photo";
import type { SheetTarget } from "./Sheet";
import { stopNumbers } from "./stops";
import { LivePanel, MiyajimaTiles, type Tool } from "./TodayBlocks";
import WeatherRow from "./Weather";
import type { DayWeather } from "@/lib/weather";
import { FERRY_DATE } from "@/data/ferry";

type Props = {
  day: TripDay;
  /** 旅行当日なら現在の時間帯 */
  nowPeriod: PeriodId | null;
  isToday: boolean;
  onOpen: (t: SheetTarget) => void;
  onMap: (placeId?: string) => void;
  onTool: (t: Tool) => void;
  weather: DayWeather;
  /** 今日がこの日なら日本時間の0時からの分（フェリー・潮位の現在表示用） */
  nowMin: number | null;
};

export default function TripView({
  day,
  nowPeriod,
  isToday,
  onOpen,
  onMap,
  onTool,
  weather,
  nowMin,
}: Props) {
  const { t, tx } = useApp();
  const numbers = stopNumbers(day);
  const n = day.index + 1;

  return (
    <div data-testid={`trip-day-${n}`}>
      {/* その日の写真と行き先 */}
      <section className="px-4 pt-3 sm:px-0" aria-labelledby={`day-title-${n}`}>
        <div className="relative overflow-hidden rounded-[22px] bg-[#dcd7cd]">
          <Photo
            spotId={day.cover}
            decorative
            priority
            sizes="(min-width: 1024px) 560px, 100vw"
            // 旅行当日は天気・フェリーを最初の画面に収めるため低めに
            className={`w-full ${isToday ? "aspect-[16/7] lg:aspect-[16/9]" : "aspect-[16/10]"}`}
            credit
            creditTop
          />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_45%,rgba(0,0,0,.55)_100%)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 text-white">
            <p className="font-latin flex items-center text-[11px] font-semibold tracking-[0.14em] text-white/80">
              {isToday && (
                <span className="mr-2 flex items-center gap-1.5 rounded-full bg-vermilion px-2 py-0.5 text-[10.5px] tracking-[0.12em] text-white" data-testid="live-badge">
                  <span className="live-dot h-1.5 w-1.5 rounded-full bg-white" />
                  {t.live.badge}
                </span>
              )}
              {t.dayShort(n)}
              {isToday && <span className="ml-1.5 font-medium tracking-normal text-white/60">/ 3 · {t.today}</span>}
            </p>
            <h2
              id={`day-title-${n}`}
              className="mt-1 flex items-baseline gap-2.5"
            >
              <span className="font-latin text-[30px] font-semibold leading-none tracking-[-0.03em]">
                {day.date.slice(5).replace("-", ".")}
              </span>
              <span className="text-[13px] font-medium text-white/85">
                {tx(day.weekday)}
              </span>
              <span className="truncate text-[16px] font-semibold">
                {tx(day.title)}
              </span>
            </h2>
          </div>
        </div>
      </section>

      {/* 旅行当日は「今日」のパネル、それ以外は天気だけ */}
      {isToday ? (
        <LivePanel day={day} weather={weather} nowPeriod={nowPeriod} nowMin={nowMin} onTool={onTool} />
      ) : weather.kind === "past" ? null : (
        <div className="mt-3 px-4 sm:px-0">
          <WeatherRow w={weather} />
        </div>
      )}

      {/* 宮島の日は潮位・フェリーをルートより上に（当日すぐ見られるように） */}
      {day.area === "miyajima" && <MiyajimaTiles nowMin={day.date === FERRY_DATE ? nowMin : null} isFerryDay={day.date === FERRY_DATE} onTool={onTool} />}

      {/* ルート：地点番号は地図と共通 */}
      <RouteStrip day={day} numbers={numbers} onMap={onMap} />

      {/* 時間帯ごとの予定 */}
      <div className="mt-2 px-4 sm:px-0">
        {day.periods.map((p) => {
          const isNow = isToday && nowPeriod === p.id;
          return (
            <section
              key={p.id}
              className="grid grid-cols-[3.25rem_1fr] border-t border-hair first:border-t-0"
              data-period={p.id}
            >
              <h3 className="pt-[15px] text-[12px] font-medium text-ink-3">
                {t.periods[p.id]}
                {isNow && (
                  <span
                    className="mt-1.5 flex w-fit items-center gap-1 rounded-full bg-vermilion px-1.5 py-0.5 text-[11px] font-semibold text-white"
                    data-testid="now-marker"
                  >
                    <span className="h-1 w-1 animate-pulse rounded-full bg-white motion-reduce:animate-none" />
                    {t.now}
                  </span>
                )}
              </h3>
              <ul>
                {p.items.map((it) => (
                  <Item
                    key={it.id}
                    item={it}
                    num={it.placeId ? numbers.get(it.placeId) : undefined}
                    onOpen={onOpen}
                    onTool={onTool}
                  />
                ))}
              </ul>
            </section>
          );
        })}
        <p className="mt-4 border-t border-hair pt-3 text-[11px] leading-relaxed text-ink-3">
          {t.trip.legend}
        </p>
      </div>
    </div>
  );
}

function Item({
  item,
  num,
  onOpen,
  onTool,
}: {
  item: TripItem;
  num?: number;
  onOpen: (t: SheetTarget) => void;
  onTool: (t: Tool) => void;
}) {
  const { t, tx } = useApp();
  const spot = item.spotId ? getSpot(item.spotId) : undefined;
  const target: SheetTarget = item.tool
    ? { placeId: item.placeId }
    : item.spotId
    ? { spotId: item.spotId, placeId: item.placeId }
    : item.placeId
      ? { placeId: item.placeId }
      : null;
  const isHotel = item.placeId === "hotel";

  // 「予定」は大半なので印を付けない（読み上げ用の文字だけ残す）。「確定」「当日決定」だけ表示
  const showStatus = item.status !== "plan";
  const status = (
    <span
      className={
        showStatus
          ? `inline-flex h-[18px] items-center rounded-full px-1.5 text-[11px] font-semibold ${
              item.status === "fixed" ? "bg-ink-1 text-white" : "border border-dashed border-ink-1/30 text-ink-2"
            }`
          : "sr-only"
      }
      data-status={item.status}
    >
      {t.status[item.status]}
    </span>
  );
  const metaLine = showStatus || !!item.time;

  const body = (
    <>
      <span className={`w-[22px] flex-none ${metaLine ? "pt-[22px]" : "pt-[13px]"}`}>
        {(num || isHotel) && (
          <span
            className={`font-latin flex h-[22px] w-[22px] items-center justify-center rounded-full text-[10.5px] font-semibold text-white ${
              isHotel ? "bg-hotel" : "bg-ink-1"
            }`}
            aria-hidden
          >
            {isHotel ? "H" : num}
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1 py-3">
        {metaLine ? (
          <span className="flex items-center gap-2">
            {status}
            {item.time && (
              <span className="font-latin text-[12px] font-medium text-ink-2">
                {tx(item.time)}
              </span>
            )}
          </span>
        ) : (
          status
        )}
        <span className={`${metaLine ? "mt-1" : ""} block text-[15.5px] font-semibold leading-snug tracking-[-0.01em]`}>
          {tx(item.title)}
        </span>
        {item.note && (
          <span className="mt-0.5 block text-[12.5px] leading-relaxed text-ink-2">
            {tx(item.note)}
          </span>
        )}
      </span>
      {spot && (
        <Photo
          spotId={spot.id}
          decorative
          sizes="64px"
          className="my-3 h-14 w-14 flex-none rounded-xl"
        />
      )}
    </>
  );

  return (
    <li className="border-b border-hair last:border-b-0">
      {target ? (
        <button
          type="button"
          onClick={() =>
            item.tool
              ? onTool({ kind: "ferry", dir: item.tool === "ferry-to-island" ? "toIsland" : "toMainland" })
              : onOpen(target)
          }
          className="press flex w-full items-start gap-3 text-left"
          aria-haspopup="dialog"
          data-item={item.id}
        >
          {body}
        </button>
      ) : (
        <div className="flex items-start gap-3" data-item={item.id}>
          {body}
        </div>
      )}
    </li>
  );
}

const MODE_ICON = {
  tram: IconTram,
  train: IconTram,
  walk: IconWalk,
  ferry: IconFerry,
};

function RouteStrip({
  day,
  numbers,
  onMap,
}: {
  day: TripDay;
  numbers: Map<string, number>;
  onMap: (placeId?: string) => void;
}) {
  const { t, tx } = useApp();
  const stops = dayStops(day);
  const modeBetween = (a: string, b: string) => {
    const r = day.route.find(
      (s) => (s.from === a && s.to === b) || (s.from === b && s.to === a),
    );
    if (r) return r.mode;
    return getPlace(a)?.view !== getPlace(b)?.view ? "train" : "walk";
  };
  return (
    <div className="mt-3 flex items-center gap-2 pl-4 pr-4 sm:px-0">
      <nav
        aria-label={t.trip.route}
        className="rail -my-1.5 min-w-0 flex-1 items-center gap-1.5 pb-2.5 pr-6 pt-1.5 [mask-image:linear-gradient(90deg,#000_85%,transparent)]"
        data-testid="route-strip"
      >
        {stops.map((id, i) => {
          const pl = getPlace(id)!;
          const Mode = i > 0 ? MODE_ICON[modeBetween(stops[i - 1], id)] : null;
          const short = tx(pl.name)
            .replace(/[（(].*?[）)]/g, "")
            .trim();
          return (
            <Fragment key={`${id}-${i}`}>
              {Mode && (
                <span className="flex items-center text-ink-3" aria-hidden>
                  <Mode className="h-3.5 w-3.5" />
                </span>
              )}
              <button
                type="button"
                onClick={() => onMap(id)}
                className="press hit flex h-8 items-center gap-1.5 rounded-full border border-hair bg-surface pl-1 pr-3 text-[12.5px] font-medium"
              >
                <span
                  className={`font-latin flex h-6 w-6 items-center justify-center rounded-full text-[10.5px] font-semibold text-white ${
                    id === "hotel" ? "bg-hotel" : "bg-ink-1"
                  }`}
                >
                  {id === "hotel" ? "H" : numbers.get(id)}
                </span>
                <span className="whitespace-nowrap">{short}</span>
              </button>
            </Fragment>
          );
        })}
      </nav>
      <button
        type="button"
        onClick={() => onMap()}
        className="press hit mb-1 flex h-8 flex-none items-center gap-1 whitespace-nowrap rounded-full bg-ink-1 px-3 text-[12.5px] font-medium text-white"
        data-testid="open-map"
      >
        {t.trip.onMap}
        <IconArrow className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
