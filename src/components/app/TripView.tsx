"use client";

import { getSpot } from "@/data/spots";
import {
  type PeriodId,
  type TripDay,
  type TripItem,
} from "@/data/trip";
import { useApp } from "@/i18n/app";
import { getPlace } from "@/data/places";
import { IconArrow, IconMap } from "./Icons";
import Photo from "./Photo";
import { LetterRevisit } from "./LoveLetter";
import type { SheetTarget } from "./Sheet";
import { stopNumbers, viewsOf } from "./stops";
import { LivePanel, MiyajimaTiles, type Tool } from "./TodayBlocks";
import WeatherRow from "./Weather";
import type { DayWeather } from "@/lib/weather";
import { FERRY_DATE } from "@/data/ferry";
import { CHAPTERS, ITEM_NOTES, SOLEMN_ITEMS } from "@/data/romance";
import { motion, useReducedMotion } from "motion/react";
import { openEditor } from "@/components/planner/bus";
import { IconDots, IconLock, IconPencil } from "@/components/planner/ui";
import { usePlannerText } from "@/i18n/planner";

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
  const chapter = CHAPTERS[day.index];
  const reduce = useReducedMotion();
  // Chapter の見出しはふわっと表示（動きを減らす設定ではそのまま）
  const reveal = reduce
    ? {}
    : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay: 0.1, ease: [0.2, 0.8, 0.2, 1] as const } };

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
          {/* 文字の下だけを暗くする（写真全体は暗くしない）。明るい空・白い建物でも読めるよう下側を濃くしている */}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_22%,rgba(34,20,26,.50)_55%,rgba(34,20,26,.82)_100%)]" />
          <div className="cover-text pointer-events-none absolute inset-x-0 bottom-0 p-4 text-white">
            {chapter && (
              <motion.p
                key={`chapter-${n}`}
                {...reveal}
                className="f-serif mb-1.5 text-[20px] font-medium italic leading-tight text-white"
                data-testid="chapter-title"
              >
                {chapter.title}
              </motion.p>
            )}
            <p className="font-latin flex items-center text-[12px] font-semibold tracking-[0.12em] text-white/90">
              {isToday && (
                <span className="mr-2 flex items-center gap-1.5 rounded-full bg-vermilion px-2 py-0.5 text-[12px] tracking-[0.1em] text-white" data-testid="live-badge">
                  <span className="live-dot h-1.5 w-1.5 rounded-full bg-white" />
                  {t.live.badge}
                </span>
              )}
              <span className="mr-1.5">CHAPTER {String(n).padStart(2, "0")} ·</span>
              {t.dayShort(n)}
              {isToday && <span className="ml-1.5 font-medium tracking-normal text-white/80">/ 3 · {t.today}</span>}
            </p>
            <h2
              id={`day-title-${n}`}
              className="mt-1 flex items-baseline gap-2.5"
            >
              <span className="font-latin text-[30px] font-semibold leading-none tracking-[-0.03em]">
                {day.date.slice(5).replace("-", ".")}
              </span>
              <span className="text-[13px] font-medium text-white/90">
                {tx(day.weekday)}
              </span>
              <span className="truncate text-[17px] font-semibold">
                {tx(day.title)}
              </span>
            </h2>
          </div>
        </div>
        {/* Chapter のひとこと（旅行当日は LIVE パネルを優先して省略） */}
        {chapter && !isToday && (
          <motion.p {...reveal} key={`chapter-msg-${n}`} className="mt-2.5 flex items-start gap-2 px-1 text-[13px] leading-relaxed text-ink-2" data-testid="chapter-message">
            <span className="mt-[3px] text-[11px] text-rose" aria-hidden>
              ♡
            </span>
            {tx(chapter.message)}
          </motion.p>
        )}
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

      {/* 地図の簡易プレビュー（番号は日程・地図で共通）。タップで地図画面へ */}
      <MapPreview day={day} onMap={onMap} />

      {/* 時間帯ごとの予定 */}
      <div className="mt-2 px-4 sm:px-0">
        <ManageButton date={day.date} />
        {day.periods.map((p) => {
          const isNow = isToday && nowPeriod === p.id;
          return (
            <section
              key={p.id}
              className="grid grid-cols-[3.25rem_1fr] border-t border-hair first:border-t-0"
              data-period={p.id}
            >
              <h3 className="pt-[15px] text-[13px] font-medium text-ink-2">
                {t.periods[p.id]}
                {isNow && (
                  <span
                    className="mt-1.5 flex w-fit items-center gap-1 rounded-full bg-vermilion px-1.5 py-0.5 text-[12px] font-semibold text-white"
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
        <p className="mt-4 border-t border-hair pt-3 text-[12.5px] leading-relaxed text-ink-3">
          {t.trip.legend}
        </p>
      </div>
      {/* 旅行中はホームが LIVE になるので、手紙はここから読み返せるようにする */}
      {isToday && <LetterRevisit />}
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
          ? `inline-flex h-[20px] items-center rounded-full px-1.5 text-[12px] font-semibold ${
              item.status === "fixed" ? "bg-ink-1 text-white" : "border border-dashed border-ink-1/30 text-ink-2"
            }`
          : "sr-only"
      }
      data-status={item.status}
    >
      {t.status[item.status]}
    </span>
  );
  const p = usePlannerText();
  const done = item.state === "completed";
  const cancelled = item.state === "cancelled";
  const metaLine = showStatus || !!item.time || done || cancelled || item.locked;

  const body = (
    <>
      <span className={`w-[22px] flex-none ${metaLine ? "pt-[22px]" : "pt-[13px]"}`}>
        {(num || isHotel) && (
          <span
            className={`font-latin flex h-[22px] w-[22px] items-center justify-center rounded-full text-[12px] font-semibold text-white ${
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
              <span className={`font-latin text-[15px] font-semibold tracking-[-0.01em] ${cancelled ? "text-ink-3 line-through" : "text-ink-1"}`} data-testid="item-time">
                {tx(item.time)}
              </span>
            )}
            {item.locked && !cancelled && (
              <span className="text-ink-3" title={p.locked} aria-label={p.locked} data-testid="item-locked">
                <IconLock className="h-3 w-3" />
              </span>
            )}
            {(done || cancelled) && (
              <span
                className={`inline-flex h-[20px] items-center rounded-full px-1.5 text-[12px] font-semibold ${done ? "bg-sea-2/15 text-sea-2" : "bg-vermilion/10 text-vermilion"}`}
                data-testid="item-state"
                data-state={item.state}
              >
                {done ? p.completedBadge : p.cancelledBadge}
              </span>
            )}
          </span>
        ) : (
          status
        )}
        <span className={`${metaLine ? "mt-1" : ""} block text-[16.5px] font-semibold leading-snug tracking-[-0.01em] ${cancelled ? "text-ink-3 line-through" : done ? "text-ink-2" : ""}`}>
          {tx(item.title)}
        </span>
        {item.note && (
          <span className="mt-0.5 block text-[13.5px] leading-relaxed text-ink-2">
            {tx(item.note)}
          </span>
        )}
        {ITEM_NOTES[item.id] && !SOLEMN_ITEMS.has(item.id) && (
          <span className="f-hand mt-1 block text-[13.5px] leading-snug text-rose-text" data-testid="item-love-note">
            {tx(ITEM_NOTES[item.id])}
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
    <li className={`flex items-start border-b border-hair last:border-b-0 ${cancelled ? "opacity-70" : ""}`} data-state={item.state}>
      {target ? (
        <button
          type="button"
          onClick={() =>
            item.tool
              ? onTool({ kind: "ferry", dir: item.tool === "ferry-to-island" ? "toIsland" : "toMainland" })
              : onOpen(target)
          }
          className="press flex min-w-0 flex-1 items-start gap-3 text-left"
          aria-haspopup="dialog"
          data-item={item.id}
        >
          {body}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-start gap-3" data-item={item.id}>
          {body}
        </div>
      )}
      {/* クイック編集（完了・時刻・中止など） */}
      <button
        type="button"
        onClick={() => openEditor({ kind: "quick", itemId: item.id })}
        className="press -mr-2 mt-1.5 flex h-11 w-10 flex-none items-center justify-center rounded-full text-ink-3"
        aria-label={p.itemMenu(tx(item.title))}
        aria-haspopup="dialog"
        data-testid="item-menu"
      >
        <IconDots />
      </button>
    </li>
  );
}

/** 予定の管理（編集画面）への入口。通常の画面の雰囲気を崩さないよう控えめに */
function ManageButton({ date }: { date: string }) {
  const p = usePlannerText();
  return (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={() => openEditor({ kind: "planner", date })}
        className="press -mr-1.5 flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold text-ink-2"
        aria-haspopup="dialog"
        data-testid="manage-plan"
      >
        <IconPencil className="h-3.5 w-3.5" />
        {p.managePlan}
      </button>
    </div>
  );
}

/** 日程ページの地図：位置関係をつかむための簡易プレビュー（操作は地図画面で） */
/**
 * 地図への導線（その日の地点を番号つきで並べる）。
 * 背景地図のプレビューは読み込みが重く、この大きさでは地名も読めないため、地図タブへのコンパクトな入口にしている。
 */
function MapPreview({ day, onMap }: { day: TripDay; onMap: (placeId?: string) => void }) {
  const { t, tx } = useApp();
  const views = viewsOf(day);
  const numbers = stopNumbers(day);
  const names = [...numbers.entries()].map(([id, k]) => {
    const pl = getPlace(id);
    return { k, name: pl ? tx(pl.short ?? pl.name) : id };
  });
  return (
    <div className="mt-3 px-4 sm:px-0">
      <button
        type="button"
        onClick={() => onMap()}
        className="press flex w-full items-center gap-3 rounded-[18px] border border-hair bg-surface px-3.5 py-3 text-left"
        aria-label={`${t.trip.onMap} · ${tx(day.title)}`}
        data-testid="open-map"
      >
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-ink-1 text-white">
          <IconMap className="h-[18px] w-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className="text-[15px] font-semibold">{t.trip.onMap}</span>
            <span className="text-[12.5px] text-ink-2">
              {t.trip.stopsCount(numbers.size)}
              {views.size > 1 && ` · ${t.map.city}・${t.map.miyajima}`}
            </span>
          </span>
          <span className="mt-0.5 line-clamp-1 text-[13px] text-ink-2" data-testid="map-preview">
            {names.map((x, i) => (
              <span key={x.k}>
                {i > 0 && <span className="mx-1 text-ink-3">›</span>}
                <span className="font-latin font-semibold text-ink-1">{x.k}</span> {x.name}
              </span>
            ))}
          </span>
        </span>
        <IconArrow className="h-4 w-4 flex-none text-ink-2" />
      </button>
    </div>
  );
}
