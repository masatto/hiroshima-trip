"use client";

import { useCallback, useEffect, useState } from "react";
import { daysBetween, toJst, TRIP_DATES } from "./time";

/**
 * 天気予報 — Open-Meteo（https://open-meteo.com/）
 * - APIキー不要・非商用無料（1日1万回・1時間5千回・1分600回まで）。データは CC BY 4.0
 * - 広島市内と宮島の2地点を1回のリクエストで取得し、端末（localStorage）に1時間キャッシュ
 * - 予報は今日から16日先まで。対象外の日は「まだ予報なし」と表示し、値を作らない
 * - 取得に失敗したら前回のキャッシュを「取得時刻つき」で表示。古いものは現在の天気を出さない
 */

export type WeatherArea = "city" | "miyajima";

export const WEATHER_POINTS: Record<WeatherArea, { lat: number; lon: number }> = {
  city: { lat: 34.3955, lon: 132.4596 }, // 広島市中区（平和記念公園〜八丁堀）
  miyajima: { lat: 34.2961, lon: 132.3199 }, // 厳島神社
};

export const WEATHER_ATTRIBUTION = {
  name: "Open-Meteo.com",
  url: "https://open-meteo.com/",
  license: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
};

export const FORECAST_DAYS = 16;
const CACHE_KEY = "hiroshima-weather-v1";
const TTL_MS = 60 * 60 * 1000; // 1時間は再取得しない
const CURRENT_MAX_AGE_MS = 3 * 60 * 60 * 1000; // 現在の気温はこの時間内に取得したものだけ表示
export const STALE_MS = 6 * 60 * 60 * 1000; // これより古い予報には「前回取得」と明示

export type DailyForecast = {
  date: string;
  code: number;
  tmax: number;
  tmin: number;
  pop: number | null;
  sunset: string; // "HH:MM"
};

export type AreaForecast = {
  current: { time: string; temp: number; code: number } | null;
  daily: DailyForecast[];
};

export type Forecast = { fetchedAt: number; areas: Record<WeatherArea, AreaForecast> };

export const forecastUrl = () => {
  const p = new URLSearchParams({
    latitude: `${WEATHER_POINTS.city.lat},${WEATHER_POINTS.miyajima.lat}`,
    longitude: `${WEATHER_POINTS.city.lon},${WEATHER_POINTS.miyajima.lon}`,
    current: "temperature_2m,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunset",
    timezone: "Asia/Tokyo",
    forecast_days: String(FORECAST_DAYS),
  });
  return `https://api.open-meteo.com/v1/forecast?${p}`;
};

type ApiOne = {
  current?: { time: string; temperature_2m: number; weather_code: number };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max?: (number | null)[];
    sunset: string[];
  };
};

export function parseForecast(json: unknown, fetchedAt: number): Forecast {
  const list = (Array.isArray(json) ? json : [json]) as ApiOne[];
  if (list.length < 2 || !list[0]?.daily?.time) throw new Error("unexpected response");
  const one = (a: ApiOne): AreaForecast => ({
    current: a.current
      ? { time: a.current.time, temp: a.current.temperature_2m, code: a.current.weather_code }
      : null,
    daily: a.daily.time.map((date, i) => ({
      date,
      code: a.daily.weather_code[i],
      tmax: a.daily.temperature_2m_max[i],
      tmin: a.daily.temperature_2m_min[i],
      pop: a.daily.precipitation_probability_max?.[i] ?? null,
      sunset: (a.daily.sunset[i] ?? "").slice(11, 16),
    })),
  });
  return { fetchedAt, areas: { city: one(list[0]), miyajima: one(list[1]) } };
}

function readCache(): Forecast | null {
  try {
    const s = localStorage.getItem(CACHE_KEY);
    return s ? (JSON.parse(s) as Forecast) : null;
  } catch {
    return null;
  }
}
function writeCache(f: Forecast) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(f));
  } catch {
    /* 保存できなくても表示はできる */
  }
}

/** その日が予報の範囲に入る最初の日（今日から 15 日先まで） */
export const forecastAvailableFrom = (date: string) => {
  const t = new Date(`${date}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() - (FORECAST_DAYS - 1));
  return t.toISOString().slice(0, 10);
};

export type WeatherState =
  | { status: "idle" }
  | { status: "loading"; data: Forecast | null }
  | { status: "ready"; data: Forecast }
  | { status: "error"; data: Forecast | null };

/**
 * 旅行日の天気予報。旅行日のどれかが予報範囲に入ったときだけ通信する。
 * now: 実際の現在時刻（プレビュー時刻ではない。予報は実時間で取得されるため）
 */
export function useForecast(enabled: boolean) {
  const [state, setState] = useState<WeatherState>({ status: "idle" });

  const load = useCallback(async (force = false) => {
    const cached = readCache();
    if (!force && cached && Date.now() - cached.fetchedAt < TTL_MS) {
      setState({ status: "ready", data: cached });
      return;
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setState({ status: "error", data: cached });
      return;
    }
    setState({ status: "loading", data: cached });
    try {
      const ctl = new AbortController();
      const timer = window.setTimeout(() => ctl.abort(), 10_000);
      const res = await fetch(forecastUrl(), { signal: ctl.signal });
      window.clearTimeout(timer);
      if (!res.ok) throw new Error(String(res.status));
      const data = parseForecast(await res.json(), Date.now());
      writeCache(data);
      setState({ status: "ready", data });
    } catch {
      setState({ status: "error", data: cached });
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    load();
    // アプリに戻ってきたとき、古ければ取り直す
    const onVis = () => document.visibilityState === "visible" && load();
    const onOnline = () => load();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", onOnline);
    };
  }, [enabled, load]);

  return { state, reload: () => load(true) };
}

/** 実時間で、旅行日のどれかが予報範囲に入っているか（旅行後は不要） */
export function weatherWanted(realNow: Date) {
  const today = toJst(realNow).date;
  const last = TRIP_DATES[TRIP_DATES.length - 1];
  if (today > last) return false;
  return daysBetween(today, TRIP_DATES[0]) <= FORECAST_DAYS - 1;
}

export type DayWeather =
  | { kind: "notYet"; from: string }
  | { kind: "none" } // 取得できない（オフライン・エラーでキャッシュもない）
  | { kind: "loading" }
  | { kind: "past" } // 過ぎた日で予報が手元にない（旅行後）→ 何も出さない
  | { kind: "ok"; day: DailyForecast; current: AreaForecast["current"]; fetchedAt: number; stale: boolean };

/** 指定日・地点の表示用データ */
export function dayWeather(state: WeatherState, area: WeatherArea, date: string, realNow: Date | null, isToday: boolean): DayWeather {
  const today = realNow ? toJst(realNow).date : null;
  if (today && daysBetween(today, date) > FORECAST_DAYS - 1) return { kind: "notYet", from: forecastAvailableFrom(date) };
  const data = state.status === "idle" ? null : state.data;
  const day = data?.areas[area].daily.find((d) => d.date === date);
  if ((!data || !day) && today && today > date) return { kind: "past" };
  if (!data || !day) return state.status === "loading" || state.status === "idle" ? { kind: "loading" } : { kind: "none" };
  const age = (realNow?.getTime() ?? Date.now()) - data.fetchedAt;
  const current = isToday && age < CURRENT_MAX_AGE_MS ? data.areas[area].current : null;
  return { kind: "ok", day, current, fetchedAt: data.fetchedAt, stale: age > STALE_MS || state.status === "error" };
}

/** WMO 天気コード → 種類 */
export type Sky = "clear" | "partly" | "cloudy" | "fog" | "drizzle" | "rain" | "snow" | "thunder";
export function skyOf(code: number): Sky {
  if (code === 0 || code === 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "thunder";
  return "cloudy";
}
