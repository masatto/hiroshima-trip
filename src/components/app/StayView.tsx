"use client";

import Link from "next/link";
import { directionsUrl, mapsSearchUrl, TRAIN_ROUTES, trainRoute } from "@/data/trip";
import { useApp } from "@/i18n/app";
import { hotelQuery, timeLabel } from "@/lib/plan/select";
import { useTrip } from "@/lib/plan/store";
import { IconArrow, IconExternal, IconFerry, IconTaxi, IconTram } from "./Icons";

/**
 * 宿・交通。ホテル名・住所・座標・予約ページ・新幹線の時刻は公開データに含めず、
 * この端末に登録した非公開情報（src/lib/plan/private）だけを表示する。
 */
export default function StayView({ onFerry, onPrivate }: { onFerry: () => void; onPrivate: () => void }) {
  const { t, tx } = useApp();
  const { priv, plan } = useTrip();
  const localIcons = [IconTram, IconTram, IconFerry, IconTaxi];
  const hotel = priv?.hotel ?? {};
  const query = hotelQuery(priv);
  // 予定のチェックイン・チェックアウト（公開の一般的な時刻）。非公開情報に登録があればそちらを表示
  const checkInItem = plan.items.find((i) => i.id === "d1-checkin");
  const checkOutItem = plan.items.find((i) => i.id === "d3-checkout");
  const checkIn = hotel.checkIn || checkInItem?.start || "";
  const checkOut = hotel.checkOut || checkOutItem?.end || "";
  const [ciMain, ...ciRest] = checkIn.split(/(?=[〜~])/);

  return (
    <div className="px-4 pt-4 sm:px-0">
      {/* ホテル */}
      <section aria-labelledby="hotel-title" data-testid="hotel-card">
        <div className="flex items-center justify-between gap-3">
          <Label>{t.stay.hotel}</Label>
          {priv && (
            <span className="rounded-full bg-ink-1/[0.06] px-2 py-0.5 text-[12px] font-medium text-ink-2" data-testid="private-badge">
              {t.stay.privateBadge}
            </span>
          )}
        </div>
        <h2 id="hotel-title" className="mt-1.5 text-[21px] font-semibold leading-snug tracking-[-0.01em]" data-testid="hotel-name">
          {hotel.name || t.stay.hotelUnregistered}
        </h2>
        <p className="mt-0.5 text-[12.5px] text-ink-2">12/28 — 12/30 · {t.stay.nightsOf(2)}</p>

        <dl className="mt-4 grid grid-cols-2 overflow-hidden rounded-[18px] bg-surface">
          <div className="p-4">
            <dt className="text-[12px] font-medium text-ink-3">{t.stay.checkIn}</dt>
            <dd className="font-latin mt-1 text-[22px] font-semibold leading-none tracking-[-0.02em]">{ciMain || "—"}</dd>
            {ciRest.length > 0 && <dd className="mt-1.5 text-[12px] text-ink-2">{ciRest.join("")}</dd>}
          </div>
          <div className="border-l border-hair p-4">
            <dt className="text-[12px] font-medium text-ink-3">{t.stay.checkOut}</dt>
            <dd className="font-latin mt-1 text-[22px] font-semibold leading-none tracking-[-0.02em]">{checkOut || "—"}</dd>
          </div>
        </dl>

        {(hotel.address || hotel.access || hotel.note) && (
          <dl className="mt-1 text-[13.5px]">
            {hotel.address && <Row label={t.stay.address}>{hotel.address}</Row>}
            {hotel.access && <Row label={t.stay.access}>{hotel.access}</Row>}
            {hotel.note && <Row label="※">{hotel.note}</Row>}
          </dl>
        )}
        {!priv && <p className="mt-3 text-[12.5px] leading-relaxed text-ink-2" data-testid="private-hint">{t.stay.privateHint}</p>}

        {query ? (
          <div className={`mt-4 grid gap-2 ${hotel.bookingUrl ? "grid-cols-3" : "grid-cols-2"}`}>
            <Action href={directionsUrl(query)} primary testid="hotel-directions">
              {t.sheet.route}
            </Action>
            <Action href={hotel.mapsUrl || mapsSearchUrl(query)}>{t.sheet.maps}</Action>
            {hotel.bookingUrl && (
              <Action href={hotel.bookingUrl} testid="hotel-booking">
                {t.stay.booking}
              </Action>
            )}
          </div>
        ) : (
          <p className="mt-3 text-[12px] text-ink-3" data-testid="hotel-need">{t.stay.needHotel}</p>
        )}
        <button
          type="button"
          onClick={onPrivate}
          className="press mt-2 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-hair bg-surface text-[13px] font-semibold"
          data-testid="open-private"
        >
          {priv ? t.stay.privateEditShort : t.stay.privateEdit}
          <IconArrow className="h-3.5 w-3.5" />
        </button>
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
              [t.stay.go, TRAIN_ROUTES.go, priv?.trains.go],
              [t.stay.back, TRAIN_ROUTES.back, priv?.trains.back],
            ] as const
          ).map(([label, tr, info], i) => {
            const time = timeLabel(info?.dep, info?.arr, true);
            return (
              <li
                key={label}
                className={`flex items-center justify-between gap-3 px-4 py-3.5 ${i ? "border-t border-hair" : ""}`}
                data-testid={i ? "shinkansen-back" : "shinkansen-go"}
              >
                <span className="min-w-0 text-[13.5px]">
                  <span className="font-latin mr-2 font-semibold">{tr.date.slice(5).replace("-", ".")}</span>
                  <span className="text-ink-2">{label}</span>
                  <span className="mt-0.5 block text-[12px] text-ink-3">
                    {tx(trainRoute(tr))}
                    {info?.name && ` · ${info.name}`}
                  </span>
                </span>
                <span className="flex flex-none flex-col items-end">
                  {time ? (
                    <span className="font-latin text-[15px] font-semibold">{tx(time)}</span>
                  ) : (
                    <span className="text-[12.5px] text-ink-3">{t.stay.timeUnregistered}</span>
                  )}
                  <span className="mt-1 inline-flex h-[20px] items-center rounded-full bg-ink-1 px-1.5 text-[12px] font-semibold text-white">
                    {t.status.fixed}
                  </span>
                </span>
              </li>
            );
          })}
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
        <p className="mt-3 text-[12px] leading-relaxed text-ink-3">{t.stay.offline}</p>
        <p className="mt-1 text-[12px] leading-relaxed text-ink-3">{t.weather.credit}</p>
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
