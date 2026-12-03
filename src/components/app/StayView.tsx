"use client";

import Link from "next/link";
import { directionsUrl, HOTEL, mapsSearchUrl, SHINKANSEN, trainRoute, trainTime } from "@/data/trip";
import { useApp } from "@/i18n/app";
import { IconArrow, IconExternal, IconFerry, IconTaxi, IconTram } from "./Icons";

export default function StayView({ onFerry }: { onFerry: () => void }) {
  const { t, tx } = useApp();
  const localIcons = [IconTram, IconTram, IconFerry, IconTaxi];

  return (
    <div className="px-4 pt-4 sm:px-0">
      {/* ホテル */}
      <section aria-labelledby="hotel-title" data-testid="hotel-card">
        <Label>{t.stay.hotel}</Label>
        <h2 id="hotel-title" className="mt-1.5 text-[21px] font-semibold leading-snug tracking-[-0.01em]">
          {tx(HOTEL.name)}
        </h2>
        <p className="mt-0.5 text-[12.5px] text-ink-2">{tx(HOTEL.nights)}</p>

        <dl className="mt-4 grid grid-cols-2 overflow-hidden rounded-[18px] bg-surface">
          <div className="p-4">
            <dt className="text-[11px] font-medium text-ink-3">{t.stay.checkIn}</dt>
            <dd className="font-latin mt-1 text-[22px] font-semibold leading-none tracking-[-0.02em]">{tx(HOTEL.checkIn).split(/[〜~]/)[0]}</dd>
            <dd className="mt-1.5 text-[11px] text-ink-2">{tx(HOTEL.checkIn).replace(/^[^〜~]*/, "")}</dd>
          </div>
          <div className="border-l border-hair p-4">
            <dt className="text-[11px] font-medium text-ink-3">{t.stay.checkOut}</dt>
            <dd className="font-latin mt-1 text-[22px] font-semibold leading-none tracking-[-0.02em]">{tx(HOTEL.checkOut)}</dd>
          </div>
        </dl>

        <dl className="mt-1 text-[13.5px]">
          <Row label={t.stay.address}>{tx(HOTEL.address)}</Row>
          <Row label={t.stay.access}>{tx(HOTEL.access)}</Row>
        </dl>
        <ul className="mt-2 space-y-0.5 text-[11.5px] leading-relaxed text-ink-3">
          <li>※ {tx(HOTEL.timeNote)}</li>
          <li>※ {tx(HOTEL.luggageNote)}</li>
        </ul>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <Action href={directionsUrl(HOTEL.mapQuery)} primary testid="hotel-directions">
            {t.sheet.route}
          </Action>
          <Action href={mapsSearchUrl(HOTEL.mapQuery)}>{t.sheet.maps}</Action>
          <Action href={HOTEL.bookingUrl} testid="hotel-booking">
            {t.stay.booking}
          </Action>
        </div>
      </section>

      {/* 新幹線 */}
      <section className="mt-9" aria-labelledby="shinkansen-title" data-testid="shinkansen-card">
        <Label>{t.stay.shinkansen}</Label>
        <h2 id="shinkansen-title" className="mt-1.5 text-[17px] font-semibold">
          {t.stay.shinkansenRoute}
        </h2>
        <ul className="mt-3 overflow-hidden rounded-[18px] bg-surface">
          {(
            [
              [t.stay.go, SHINKANSEN.go],
              [t.stay.back, SHINKANSEN.back],
            ] as const
          ).map(([label, tr], i) => (
            <li
              key={label}
              className={`flex items-center justify-between gap-3 px-4 py-3.5 ${i ? "border-t border-hair" : ""}`}
              data-testid={i ? "shinkansen-back" : "shinkansen-go"}
            >
              <span className="min-w-0 text-[13.5px]">
                <span className="font-latin mr-2 font-semibold">{tr.date.slice(5).replace("-", ".")}</span>
                <span className="text-ink-2">{label}</span>
                <span className="mt-0.5 block text-[12px] text-ink-3">{tx(trainRoute(tr))}</span>
              </span>
              <span className="flex flex-none flex-col items-end">
                <span className="font-latin text-[15px] font-semibold">{tx(trainTime(tr))}</span>
                <span className="mt-1 inline-flex h-[18px] items-center rounded-full bg-ink-1 px-1.5 text-[10.5px] font-semibold text-white">
                  {t.status.fixed}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[12px] leading-relaxed text-ink-2">{t.stay.shinkansenNote}</p>
      </section>

      {/* 市内の移動 */}
      <section className="mt-9" aria-labelledby="local-title">
        <Label id="local-title">{t.stay.local}</Label>
        <ul className="mt-2">
          {t.stay.localItems.map((it, i) => {
            const Icon = localIcons[i];
            return (
              <li key={it.title} className="flex gap-3 border-b border-hair py-3 last:border-b-0">
                <span className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full bg-surface text-ink-2">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-semibold">{it.title}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-relaxed text-ink-2">{it.body}</span>
                </span>
                {Icon === IconFerry && (
                  <button
                    type="button"
                    onClick={onFerry}
                    className="press hit mt-0.5 h-8 flex-none self-start rounded-full bg-ink-1 px-3 text-[12px] font-semibold text-white"
                    data-testid="stay-ferry"
                  >
                    {t.ferry.all}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* その他 */}
      <section className="mt-9" aria-labelledby="more-title">
        <Label id="more-title">{t.stay.more}</Label>
        <ul className="mt-2 overflow-hidden rounded-[18px] bg-surface">
          <li>
            <Link href="/hearing/" className="press flex min-h-12 items-center justify-between px-4 text-[14px]" data-testid="link-hearing">
              {t.stay.hearing}
              <IconArrow className="h-4 w-4 text-ink-3" />
            </Link>
          </li>
          <li className="border-t border-hair">
            <Link href="/credits/" className="press flex min-h-12 items-center justify-between px-4 text-[14px]" data-testid="link-credits">
              {t.stay.credits}
              <IconArrow className="h-4 w-4 text-ink-3" />
            </Link>
          </li>
        </ul>
        <p className="mt-3 text-[11px] leading-relaxed text-ink-3">{t.stay.offline}</p>
        <p className="mt-1 text-[11px] leading-relaxed text-ink-3">{t.weather.credit}</p>
      </section>
    </div>
  );
}

function Label({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <h3 id={id} className="text-[12px] font-semibold text-ink-3">
      {children}
    </h3>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 border-b border-hair py-3">
      <dt className="w-20 flex-none text-[12px] text-ink-3">{label}</dt>
      <dd className="leading-relaxed">{children}</dd>
    </div>
  );
}

export function Action({ href, children, primary, testid }: { href: string; children: React.ReactNode; primary?: boolean; testid?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`press flex min-h-11 items-center justify-center gap-1 rounded-full px-3 text-center text-[12.5px] font-semibold ${
        primary ? "bg-ink-1 text-white" : "bg-surface text-ink-1 ring-1 ring-hair"
      }`}
      data-testid={testid}
    >
      {children}
      <IconExternal className="h-3 w-3 flex-none opacity-60" />
    </a>
  );
}
