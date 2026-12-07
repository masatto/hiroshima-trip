"use client";

import { useApp } from "@/i18n/app";
import { toJst } from "@/lib/time";
import { skyOf, WEATHER_ATTRIBUTION, type DayWeather } from "@/lib/weather";
import { IconSky, IconSunset } from "./Icons";

const fmtFetched = (ms: number) => {
  const { date, hour, minute } = toJst(new Date(ms));
  return `${Number(date.slice(5, 7))}/${Number(date.slice(8))} ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};
const fmtDate = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8))}`;

/** 天気の1行表示（日程の各日・旅行当日の画面で共通） */
export default function WeatherRow({ w, tone = "light" }: { w: DayWeather; tone?: "light" | "dark" }) {
  const { t } = useApp();
  const sub = tone === "dark" ? "text-white/60" : "text-ink-3";

  if (w.kind === "past") return null;
  if (w.kind !== "ok") {
    const text = w.kind === "notYet" ? t.weather.notYet(fmtDate(w.from)) : w.kind === "loading" ? t.weather.loading : t.weather.none;
    return (
      <p className={`text-[12px] ${sub}`} data-testid="weather" data-state={w.kind}>
        {text}
      </p>
    );
  }

  const { day, current } = w;
  const sky = skyOf(current?.code ?? day.code);
  return (
    <div data-testid="weather" data-state={w.stale ? "stale" : "ok"}>
      <div className="flex items-center gap-3">
        <IconSky sky={sky} className="h-8 w-8 flex-none" />
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline gap-2">
            {current && (
              <span className="font-latin text-[24px] font-semibold leading-none tracking-[-0.03em]" data-testid="weather-now">
                {Math.round(current.temp)}°
              </span>
            )}
            <span className="text-[13px] font-semibold">{t.weather.sky[skyOf(day.code)]}</span>
          </p>
          <p className={`font-latin mt-1 flex flex-wrap gap-x-3 text-[12px] ${tone === "dark" ? "text-white/80" : "text-ink-2"}`}>
            <span>
              {t.weather.max} <b className="font-semibold">{Math.round(day.tmax)}°</b> / {t.weather.min} <b className="font-semibold">{Math.round(day.tmin)}°</b>
            </span>
            {day.pop !== null && (
              <span data-testid="weather-pop">
                {t.weather.pop} <b className="font-semibold">{day.pop}%</b>
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <IconSunset className="h-3.5 w-3.5" />
              {t.weather.sunset} <b className="font-semibold">{day.sunset}</b>
            </span>
          </p>
        </div>
      </div>
      <p className={`mt-1.5 text-[11.5px] ${sub}`} data-testid="weather-updated">
        {w.stale ? t.weather.stale(fmtFetched(w.fetchedAt)) : t.weather.updated(fmtFetched(w.fetchedAt))} ·{" "}
        <a href={WEATHER_ATTRIBUTION.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
          Open-Meteo.com
        </a>{" "}
        (
        <a href={WEATHER_ATTRIBUTION.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
          {WEATHER_ATTRIBUTION.license}
        </a>
        )
      </p>
    </div>
  );
}
