"use client";

import { directionsUrl, HOTEL, mapsSearchUrl } from "@/data/trip";
import { useStory } from "@/i18n/story";
import Reveal from "./Reveal";

export default function Stay() {
  const { s, tx } = useStory();
  return (
    <section id="stay" className="bg-paper-2 px-6 py-24 text-night sm:px-12" aria-labelledby="stay-title">
      <div className="mx-auto max-w-3xl">
        <Reveal>
          <p className="font-latin text-[11px] tracking-[0.42em] text-fog" data-anchor>
            {s.stay.label}
          </p>
          <h2 id="stay-title" className="font-display mt-4 text-[clamp(26px,6.6vw,42px)]">
            {s.stay.title}
          </h2>
        </Reveal>

        {/* ホテル */}
        <Reveal className="mt-10 rounded-[24px] bg-paper p-6 shadow-[0_1px_0_rgba(20,17,15,.04),0_20px_50px_-30px_rgba(20,17,15,.35)]" data-testid="hotel-card">
          <p className="font-latin text-[11px] tracking-[0.35em] text-fog">{s.stay.hotelLabel}</p>
          <h3 className="font-display mt-2 text-[22px] leading-snug">{tx(HOTEL.name)}</h3>
          <p className="mt-1 text-[13px] text-graphite">{tx(HOTEL.nights)}</p>
          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 text-[14px]">
            <div>
              <dt className="text-[11.5px] font-semibold text-fog">{s.stay.checkIn}</dt>
              <dd className="font-latin mt-1 text-[18px] leading-snug">{tx(HOTEL.checkIn)}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] font-semibold text-fog">{s.stay.checkOut}</dt>
              <dd className="font-latin mt-1 text-[18px] leading-snug">{tx(HOTEL.checkOut)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[11.5px] font-semibold text-fog">{s.stay.address}</dt>
              <dd className="mt-1 leading-relaxed">{tx(HOTEL.address)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[11.5px] font-semibold text-fog">{s.stay.access}</dt>
              <dd className="mt-1 leading-relaxed">{tx(HOTEL.access)}</dd>
            </div>
          </dl>
          <ul className="mt-5 space-y-1 text-[12.5px] leading-relaxed text-graphite">
            <li>※ {tx(HOTEL.timeNote)}</li>
            <li>※ {tx(HOTEL.luggageNote)}</li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <a
              href={directionsUrl(HOTEL.mapQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-full bg-night px-5 text-[13.5px] font-semibold text-paper"
              data-testid="hotel-directions"
            >
              {s.sheet.route} ↗
            </a>
            <a
              href={mapsSearchUrl(HOTEL.mapQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-full border border-night/20 px-5 text-[13.5px] font-medium"
            >
              {s.stay.openMap} ↗
            </a>
            <a
              href={HOTEL.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-full border border-night/20 px-5 text-[13.5px] font-medium"
              data-testid="hotel-booking"
            >
              {s.stay.booking} ↗
            </a>
          </div>
        </Reveal>

        {/* 新幹線 */}
        <Reveal className="mt-6 rounded-[24px] bg-night p-6 text-paper" data-testid="shinkansen-card">
          <p className="font-latin text-[11px] tracking-[0.35em] text-white/55">{s.stay.shinkansenLabel}</p>
          <h3 className="font-display mt-2 text-[22px]">{s.stay.shinkansenTitle}</h3>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {[s.stay.go, s.stay.back].map((l) => (
              <div key={l} className="rounded-2xl bg-white/6 p-4 ring-1 ring-white/10">
                <p className="text-[12px] text-white/65">{l}</p>
                <p className="mt-2 text-[15px] font-semibold text-gold">{s.stay.undecided}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-white/70">{s.stay.shinkansenNote}</p>
        </Reveal>

        {/* 市内の移動 */}
        <Reveal className="mt-14">
          <p className="font-latin text-[11px] tracking-[0.35em] text-fog">{s.stay.localLabel}</p>
          <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
            {s.stay.local.map((it, i) => (
              <li key={i} className="border-t border-night/10 py-4">
                <p className="font-display text-[16.5px]">{it.title}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-graphite">{it.body}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[12px] leading-relaxed text-fog">{s.stay.offline}</p>
        </Reveal>
      </div>
    </section>
  );
}
