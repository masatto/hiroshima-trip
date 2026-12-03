/** Open-Meteo の応答の形をしたテスト用データ（2地点、start から16日分） */
export function weatherFixture(start: string, opts: { city?: number; miyajima?: number } = {}) {
  const days = Array.from({ length: 16 }, (_, i) => {
    const d = new Date(`${start}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
  const one = (base: number, code: number) => ({
    latitude: 34.4,
    longitude: 132.4,
    timezone: "Asia/Tokyo",
    current: { time: `${start}T10:00`, interval: 900, temperature_2m: base + 0.4, weather_code: code },
    daily: {
      time: days,
      weather_code: days.map(() => code),
      temperature_2m_max: days.map(() => base + 3),
      temperature_2m_min: days.map(() => base - 4),
      precipitation_probability_max: days.map(() => 20),
      sunset: days.map((d) => `${d}T17:03`),
    },
  });
  return [one(opts.city ?? 8, 2), one(opts.miyajima ?? 7, 1)];
}
