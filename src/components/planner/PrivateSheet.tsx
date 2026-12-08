"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { PT } from "@/i18n/planner";
import { parseMapsUrl } from "@/lib/plan/maps";
import { setPrivate, useTrip } from "@/lib/plan/store";
import type { PrivateTravelInfo } from "@/lib/plan/types";
import { validatePrivate, validLat, validLon } from "@/lib/plan/validate";
import { toast } from "./bus";
import PickMap from "./PickMap";
import { Btn, Confirm, FullScreen, inputCls, Label } from "./ui";

/**
 * ホテル・新幹線の詳細（S-11）。この端末の localStorage にだけ保存する。
 * 公開ソース・ビルド・共有リンク（明示しない限り）・履歴の復元には含めない。
 */
export default function PrivateSheet({ onClose }: { onClose: () => void }) {
  const { lang } = useI18n();
  const t = PT[lang];
  const { priv } = useTrip();
  const h = priv?.hotel ?? {};
  const [f, setF] = useState({
    name: h.name ?? "",
    address: h.address ?? "",
    lat: h.lat !== undefined ? String(h.lat) : "",
    lon: h.lon !== undefined ? String(h.lon) : "",
    mapsUrl: h.mapsUrl ?? "",
    bookingUrl: h.bookingUrl ?? "",
    checkIn: h.checkIn ?? "",
    checkOut: h.checkOut ?? "",
    access: h.access ?? "",
    note: h.note ?? "",
    goDep: priv?.trains.go.dep ?? "",
    goArr: priv?.trains.go.arr ?? "",
    goName: priv?.trains.go.name ?? "",
    backDep: priv?.trains.back.dep ?? "",
    backArr: priv?.trains.back.arr ?? "",
    backName: priv?.trains.back.name ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [askDelete, setAskDelete] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = () => {
    setError(null);
    const num = (s: string) => (s.trim() === "" ? undefined : Number(s));
    const lat = num(f.lat);
    const lon = num(f.lon);
    const opt = (s: string) => (s.trim() ? s.trim() : undefined);
    const info = {
      hotel: {
        name: opt(f.name),
        address: opt(f.address),
        ...(lat !== undefined || lon !== undefined ? { lat, lon } : {}),
        mapsUrl: opt(f.mapsUrl),
        bookingUrl: opt(f.bookingUrl),
        checkIn: opt(f.checkIn),
        checkOut: opt(f.checkOut),
        access: opt(f.access),
        note: opt(f.note),
      },
      trains: {
        go: { dep: opt(f.goDep), arr: opt(f.goArr), name: opt(f.goName) },
        back: { dep: opt(f.backDep), arr: opt(f.backArr), name: opt(f.backName) },
      },
      updatedAt: new Date().toISOString(),
    };
    const v = validatePrivate(JSON.parse(JSON.stringify(info)));
    if (!v.ok) {
      const codes = v.errors.map((e) => e.code);
      setError(codes.includes("coords") ? t.opError["bad-coords"] : codes.includes("bad-url") ? t.bookingBad : codes.some((c) => c.includes("time") || c.includes("dep") || c.includes("arr")) ? t.opError["invalid-time"] : t.err.invalid);
      return;
    }
    const r = setPrivate(v.value as PrivateTravelInfo);
    if (!r.ok) {
      setError(t.err.unavailable);
      return;
    }
    toast({ text: t.privateSaved });
    onClose();
  };

  const field = (k: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <Label htmlFor={`pv-${k}`}>{label}</Label>
      <input id={`pv-${k}`} className={inputCls} value={f[k]} onChange={set(k)} autoComplete="off" data-testid={`pv-${k}`} {...props} />
    </div>
  );

  return (
    <FullScreen
      open
      onClose={onClose}
      title={t.privateTitle}
      testId="private-sheet"
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <Btn onClick={onClose}>{t.cancel}</Btn>
          <Btn primary onClick={save} testId="private-save">
            {t.save}
          </Btn>
        </div>
      }
    >
      <div className="space-y-4 px-4 pb-10 pt-4">
        <p className="rounded-xl bg-ink-1/[0.05] px-3 py-2.5 text-[13px] leading-relaxed text-ink-2">{t.privateLead}</p>
        {error && (
          <p role="alert" className="rounded-xl bg-vermilion/10 px-3 py-2 text-[13.5px] text-vermilion" data-testid="private-error">
            {error}
          </p>
        )}
        {field("name", t.hotelName)}
        {field("address", t.hotelAddress)}
        <div>
          <Label htmlFor="pv-mapsUrl">{t.hotelMapsUrl}</Label>
          <input
            id="pv-mapsUrl"
            type="url"
            className={inputCls}
            value={f.mapsUrl}
            autoComplete="off"
            onChange={(e) => {
              const v = e.target.value;
              const p = v.trim() ? parseMapsUrl(v) : null;
              setF((x) => ({ ...x, mapsUrl: v, ...(p?.kind === "ok" && p.lat !== undefined && p.lon !== undefined ? { lat: String(p.lat), lon: String(p.lon) } : {}) }));
            }}
            data-testid="pv-mapsUrl"
          />
        </div>
        <fieldset>
          <legend className="text-[12.5px] font-semibold text-ink-2">{t.hotelCoords}</legend>
          <div className="mt-1 grid grid-cols-2 gap-3">
            {field("lat", t.lat, { inputMode: "decimal" })}
            {field("lon", t.lon, { inputMode: "decimal" })}
          </div>
          <Btn className="mt-2" onClick={() => setPicking(true)} testId="pv-pick">
            {t.pickOnMap}
          </Btn>
        </fieldset>
        {field("bookingUrl", t.hotelBookingUrl, { type: "url" })}
        <div className="grid grid-cols-2 gap-3">
          {field("checkIn", t.hotelCheckIn)}
          {field("checkOut", t.hotelCheckOut)}
        </div>
        {field("access", t.hotelAccess)}
        <div>
          <Label htmlFor="pv-note">{t.hotelNote}</Label>
          <textarea id="pv-note" className={`${inputCls} min-h-20 py-2`} value={f.note} onChange={set("note")} />
        </div>

        {(
          [
            ["go", t.trainGo],
            ["back", t.trainBack],
          ] as const
        ).map(([k, label]) => (
          <fieldset key={k} className="rounded-2xl border border-hair p-3">
            <legend className="px-1 text-[12.5px] font-semibold text-ink-2">{label}</legend>
            <div className="grid grid-cols-2 gap-3">
              {field(k === "go" ? "goDep" : "backDep", t.dep, { type: "time" })}
              {field(k === "go" ? "goArr" : "backArr", t.arr, { type: "time" })}
            </div>
            <div className="mt-2">{field(k === "go" ? "goName" : "backName", t.trainName)}</div>
          </fieldset>
        ))}

        {priv && (
          <Btn danger className="w-full" onClick={() => setAskDelete(true)} testId="private-delete">
            {t.privateDelete}
          </Btn>
        )}
      </div>
      {picking && (
        <PickMap
          lat={f.lat && validLat(Number(f.lat)) && validLon(Number(f.lon)) ? Number(f.lat) : undefined}
          lon={f.lon && validLat(Number(f.lat)) && validLon(Number(f.lon)) ? Number(f.lon) : undefined}
          onClose={() => setPicking(false)}
          onPick={(la, lo) => {
            setF((x) => ({ ...x, lat: String(la), lon: String(lo) }));
            setPicking(false);
          }}
        />
      )}
      <Confirm
        open={askDelete}
        title={t.privateDeleteTitle}
        body={t.privateDeleteBody}
        ok={t.delete}
        cancel={t.cancel}
        danger
        onOk={() => {
          setAskDelete(false);
          if (setPrivate(null).ok) {
            toast({ text: t.privateDeleted });
            onClose();
          }
        }}
        onCancel={() => setAskDelete(false)}
        testId="confirm-private-delete"
      />
    </FullScreen>
  );
}
