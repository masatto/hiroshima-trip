"use client";

import { distanceM, getPlace, type MapView as View } from "@/data/places";
import type { TripDay } from "@/data/trip";
import { useApp } from "@/i18n/app";
import { IconArrow } from "./Icons";
import MapPanel from "./MapPanel";
import { periodsAt, stopNumbers, viewsOf } from "./stops";

type Props = {
  day: TripDay;
  view: View;
  selected: string | null;
  onView: (v: View) => void;
  onSelect: (id: string | null) => void;
  onOpen: (placeId: string) => void;
};

export default function MapView({ day, view, selected, onView, onSelect, onOpen }: Props) {
  const { t, tx } = useApp();
  const n = day.index + 1;
  const numbers = stopNumbers(day);
  const views = viewsOf(day);
  const hotel = getPlace("hotel")!;
  const stops = [...(view === "city" ? ["hotel"] : []), ...numbers.keys()]
    .map((id) => getPlace(id)!)
    .filter((p) => p.view === view);

  return (
    <div className="px-4 pt-3 sm:px-0">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[13px] font-semibold">
          <span className="font-latin tracking-[0.06em]">{t.dayShort(n)}</span>
          <span className="ml-2 font-normal text-ink-2">{tx(day.title)}</span>
        </h2>
        <div role="tablist" aria-label={t.tabs.map} className="flex rounded-full bg-ink-1/[0.06] p-0.5">
          {(["city", "miyajima"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              onClick={() => onView(v)}
              className={`press hit relative min-h-8 rounded-full px-3 text-[12px] font-medium ${
                view === v ? "bg-surface text-ink-1 shadow-[0_1px_2px_rgba(0,0,0,.08)]" : "text-ink-2"
              }`}
              data-testid={`map-view-${v}`}
            >
              {t.map[v]}
              {views.has(v) && view !== v && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-vermilion" />}
            </button>
          ))}
        </div>
      </div>

      <MapPanel
        day={n}
        view={view}
        selected={selected}
        onSelect={onSelect}
        onOpen={onOpen}
        className="mt-3 h-[min(58svh,560px)] rounded-[22px]"
      />

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-2">
        <Legend dash={undefined} color="#161514" label={t.map.tram} />
        <Legend dash="0.5 5" color="#161514" label={t.map.walk} />
        <Legend dash="6 4" color="#2e6f7d" label={t.map.ferry} />
      </div>
      <p className="mt-1.5 text-[11px] text-ink-3" data-testid="map-note">
        {t.map.note}
      </p>

      {/* 地点リスト（番号は日程と共通） */}
      <ul className="mt-4 border-t border-hair" data-testid="map-stops">
        {stops.length === 0 && <li className="py-4 text-[13px] text-ink-3">{t.map.noStops}</li>}
        {stops.map((pl) => {
          const num = numbers.get(pl.id);
          const dist = pl.view === "city" && pl.id !== "hotel" ? distanceM(hotel, pl) : null;
          const on = selected === pl.id;
          return (
            <li key={pl.id} className="border-b border-hair">
              <button
                type="button"
                onClick={() => (on ? onOpen(pl.id) : onSelect(pl.id))}
                className={`press flex min-h-[52px] w-full items-center gap-3 py-2 text-left ${on ? "bg-ink-1/[0.03]" : ""}`}
                aria-pressed={on}
              >
                <span
                  className={`font-latin flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full text-[10.5px] font-semibold text-white ${
                    pl.id === "hotel" ? "bg-hotel" : on ? "bg-vermilion" : "bg-ink-1"
                  }`}
                >
                  {pl.id === "hotel" ? "H" : num}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-medium">{tx(pl.name)}</span>
                  <span className="block text-[11.5px] text-ink-3">
                    {periodsAt(day, pl.id)
                      .map((p) => t.periods[p])
                      .join(" · ")}
                    {dist !== null &&
                      ` · ${t.map.fromHotel(dist < 1000 ? `${Math.round(dist / 50) * 50}m` : `${(dist / 1000).toFixed(1)}km`)}`}
                  </span>
                </span>
                <IconArrow className="h-4 w-4 flex-none text-ink-3" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Legend({ dash, color, label }: { dash?: string; color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <svg width="22" height="4" aria-hidden>
        <line x1="2" y1="2" x2="20" y2="2" stroke={color} strokeWidth="2" strokeLinecap="round" strokeDasharray={dash} />
      </svg>
      {label}
    </span>
  );
}
