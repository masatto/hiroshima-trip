"use client";

import { useEffect, useRef } from "react";
import { getPlace } from "@/data/places";
import { getSpot } from "@/data/spots";
import { directionsUrl, HOTEL, mapsSearchUrl } from "@/data/trip";
import { useStory } from "@/i18n/story";
import Photo from "./Photo";

export type SheetTarget = { spotId?: string; placeId?: string } | null;

/** 写真・紹介・地図リンクを出す下からのシート（ネイティブ <dialog> でフォーカス管理と Esc に対応） */
export default function DetailSheet({ target, onClose }: { target: SheetTarget; onClose: () => void }) {
  const { s, tx } = useStory();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (target && !d.open) {
      d.showModal();
      d.querySelector<HTMLElement>("[data-scroll]")?.scrollTo({ top: 0 });
    } else if (!target && d.open) d.close();
  }, [target]);

  // 背景のスクロールを止める（iOS で背面が動かないように）
  useEffect(() => {
    if (!target) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [target]);

  const place = target?.placeId ? getPlace(target.placeId) : undefined;
  const spot = getSpot(target?.spotId ?? place?.spotId ?? "");
  const isHotel = place?.id === "hotel";
  const title = spot ? tx(spot.name) : place ? tx(place.name) : "";
  const query = spot?.mapQuery ?? place?.mapQuery ?? "";

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      data-testid="detail-sheet"
    >
      {target && (
        <div className="flex max-h-[92svh] flex-col">
          <div data-scroll className="overflow-y-auto overscroll-contain pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            {spot && (
              <Photo spotId={spot.id} sizes="(min-width: 640px) 640px, 100vw" credit className="aspect-[4/3] w-full sm:aspect-[16/9]" />
            )}
            <div className="px-6 pt-6">
              {spot && <p className="font-latin text-[11px] tracking-[0.3em] text-fog">{tx(spot.area)}</p>}
              <h2 id="sheet-title" className="font-display mt-1 text-[26px] leading-snug">
                {title}
              </h2>

              {spot && (
                <>
                  <p className="mt-4 text-[15px] leading-[1.9] text-graphite">{tx(spot.description)}</p>
                  <dl className="mt-6 space-y-4 border-t border-night/10 pt-5 text-[14px]">
                    <Row label={s.sheet.highlight}>{tx(spot.highlight)}</Row>
                    <div className="grid grid-cols-2 gap-4">
                      <Row label={s.sheet.duration}>{tx(spot.duration)}</Row>
                      <Row label={s.sheet.access}>{tx(spot.access)}</Row>
                    </div>
                    <Row
                      label={
                        <>
                          {s.sheet.winter}
                          {spot.winter.needsCheck && (
                            <span className="ml-2 rounded-full bg-[#f3dfc4] px-2 py-0.5 text-[10.5px] font-semibold text-[#7a4a12]">
                              {s.sheet.needsCheck}
                            </span>
                          )}
                        </>
                      }
                    >
                      {tx(spot.winter.note)}
                    </Row>
                  </dl>
                </>
              )}

              {isHotel && (
                <dl className="mt-5 space-y-3 text-[14px]">
                  <Row label={s.stay.address}>{tx(HOTEL.address)}</Row>
                  <Row label={s.stay.access}>{tx(HOTEL.access)}</Row>
                  <div className="grid grid-cols-2 gap-4">
                    <Row label={s.stay.checkIn}>{tx(HOTEL.checkIn)}</Row>
                    <Row label={s.stay.checkOut}>{tx(HOTEL.checkOut)}</Row>
                  </div>
                </dl>
              )}

              {query && (
                <div className="mt-7 flex flex-wrap gap-2">
                  <a
                    href={directionsUrl(query)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center rounded-full bg-night px-5 text-[13.5px] font-semibold text-paper"
                  >
                    {s.sheet.route} ↗
                  </a>
                  <a
                    href={mapsSearchUrl(query)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center rounded-full border border-night/20 px-5 text-[13.5px] font-medium"
                  >
                    {s.sheet.map} ↗
                  </a>
                  {spot?.officialUrl && (
                    <a
                      href={spot.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center rounded-full border border-night/20 px-5 text-[13.5px] font-medium"
                    >
                      {s.sheet.official} ↗
                    </a>
                  )}
                  {isHotel && (
                    <a
                      href={HOTEL.bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center rounded-full border border-night/20 px-5 text-[13.5px] font-medium"
                    >
                      {s.stay.booking} ↗
                    </a>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={onClose}
                className="mt-6 min-h-12 w-full rounded-full bg-paper-2 text-[14px] font-medium"
              >
                {s.sheet.close}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={s.sheet.close}
            className="glass absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-[18px] text-white"
          >
            ×
          </button>
        </div>
      )}
    </dialog>
  );
}

function Row({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[11.5px] font-semibold tracking-wide text-fog">{label}</dt>
      <dd className="mt-1 leading-relaxed text-night">{children}</dd>
    </div>
  );
}
