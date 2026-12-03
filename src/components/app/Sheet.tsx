"use client";

import { getPlace, PLACES } from "@/data/places";
import { getSpot } from "@/data/spots";
import { directionsUrl, HOTEL, mapsSearchUrl, scheduleRefs } from "@/data/trip";
import { useApp } from "@/i18n/app";
import BottomSheet from "./BottomSheet";
import { IconArrow, IconTide } from "./Icons";
import Photo from "./Photo";
import { Action } from "./StayView";

export type SheetTarget = { spotId?: string; placeId?: string } | null;

/**
 * 詳細のボトムシート（ネイティブ <dialog>：フォーカス管理・Esc・背面の不活性化はブラウザ任せ）。
 * 上部のつまみを下へドラッグしても閉じられる。
 */
/** 宮島の潮位と関係のある場所（詳細から潮位ビューを開けるように） */
const TIDE_SPOTS = new Set(["itsukushima"]);

/** 詳細のボトムシート（スポット・地点） */
export default function Sheet({
  target,
  onClose,
  onShowOnMap,
  onTide,
}: {
  target: SheetTarget;
  onClose: () => void;
  onShowOnMap: (placeId: string, day?: number) => void;
  onTide: () => void;
}) {
  const { t, tx } = useApp();
  const place = target?.placeId ? getPlace(target.placeId) : target?.spotId ? PLACES.find((p) => p.spotId === target.spotId) : undefined;
  const spot = getSpot(target?.spotId ?? place?.spotId ?? "");
  const isHotel = place?.id === "hotel";
  const query = spot?.mapQuery ?? place?.mapQuery ?? "";
  const refs = spot ? scheduleRefs(spot.id) : [];

  return (
    <BottomSheet open={!!target} onClose={onClose} labelledBy="sheet-title" testId="detail-sheet" overPhoto={!!spot}>
            {spot ? (
              <Photo spotId={spot.id} sizes="(min-width: 640px) 560px, 100vw" credit className="aspect-[3/2] w-full" />
            ) : (
              <div className="h-12" />
            )}
            <div className="px-5 pt-5">
              {spot && <p className="text-[11.5px] text-ink-3">{tx(spot.area)}</p>}
              <h2 id="sheet-title" className="mt-0.5 text-[22px] font-semibold leading-snug tracking-[-0.01em]">
                {spot ? tx(spot.name) : place ? tx(place.name) : ""}
              </h2>

              {refs.length > 0 && (
                <p className="mt-2 flex flex-wrap gap-1.5" data-testid="sheet-schedule">
                  {refs.map((r) => (
                    <span key={r.day} className="rounded-full bg-ink-1/[0.06] px-2 py-0.5 text-[11.5px] font-medium">
                      <span className="font-latin font-semibold">{t.dayShort(r.day)}</span> · {t.periods[r.period]} · {t.status[r.status]}
                    </span>
                  ))}
                </p>
              )}

              {spot && (
                <>
                  <p className="mt-4 text-[14px] leading-[1.8] text-ink-2">{tx(spot.description)}</p>
                  <dl className="mt-4 text-[13.5px]">
                    <Row label={t.sheet.highlight}>{tx(spot.highlight)}</Row>
                    <Row label={t.sheet.duration}>{tx(spot.duration)}</Row>
                    <Row label={t.sheet.access}>{tx(spot.access)}</Row>
                    <Row
                      label={t.sheet.winter}
                      badge={spot.winter.needsCheck ? t.sheet.needsCheck : undefined}
                    >
                      {tx(spot.winter.note)}
                    </Row>
                  </dl>
                </>
              )}

              {isHotel && (
                <dl className="mt-3 text-[13.5px]">
                  <Row label={t.stay.address}>{tx(HOTEL.address)}</Row>
                  <Row label={t.stay.checkIn}>{tx(HOTEL.checkIn)}</Row>
                  <Row label={t.stay.checkOut}>{tx(HOTEL.checkOut)}</Row>
                </dl>
              )}

              {query && (
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <Action href={directionsUrl(query)} primary>
                    {t.sheet.route}
                  </Action>
                  <Action href={mapsSearchUrl(query)}>{t.sheet.maps}</Action>
                  {spot?.officialUrl && <Action href={spot.officialUrl}>{t.sheet.official}</Action>}
                  {isHotel && <Action href={HOTEL.bookingUrl}>{t.stay.booking}</Action>}
                </div>
              )}
              {spot && TIDE_SPOTS.has(spot.id) && (
                <button
                  type="button"
                  onClick={onTide}
                  className="press mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-hair bg-surface text-[13px] font-semibold"
                  data-testid="sheet-tide"
                >
                  <IconTide className="h-4 w-4 text-sea-2" />
                  {t.tide.open} · 12.29
                </button>
              )}
              {place && (
                <button
                  type="button"
                  onClick={() => onShowOnMap(place.id, refs[0]?.day)}
                  className="press mt-2 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold text-ink-1"
                  data-testid="sheet-show-on-map"
                >
                  {t.sheet.showOnMap}
                  <IconArrow className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
    </BottomSheet>
  );
}

function Row({ label, badge, children }: { label: string; badge?: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 border-t border-hair py-3">
      <dt className="w-[5.5rem] flex-none text-[12px] text-ink-3">
        {label}
        {badge && (
          <span className="mt-1 block w-fit rounded-full bg-[#f3e6c9] px-1.5 py-px text-[11px] font-semibold text-[#6d5016]">{badge}</span>
        )}
      </dt>
      <dd className="leading-relaxed">{children}</dd>
    </div>
  );
}
