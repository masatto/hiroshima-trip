"use client";

import { useMemo, useState } from "react";
import { getPlace } from "@/data/places";
import { SPOTS } from "@/data/spots";
import { useI18n } from "@/i18n/I18nProvider";
import { PT } from "@/i18n/planner";
import { parseMapsUrl } from "@/lib/plan/maps";
import { addItem, addSpot, placeForSpot, updateItem, type Body, type OpError } from "@/lib/plan/ops";
import { newId } from "@/lib/plan/repo";
import { byVisit, DAY_META, periodRank } from "@/lib/plan/select";
import { periodAt } from "@/lib/plan/live";
import { CATEGORIES, PERIODS, type Category, type Confirm as ConfirmKind, type PeriodId } from "@/lib/plan/types";
import { hm, LIMITS, safeUrl, validLat, validLon } from "@/lib/plan/validate";
import { useApp } from "@/i18n/app";
import { Btn, Choice, FullScreen, IconLock, inputCls, Label } from "./ui";
import { dayLabel, itemName } from "./fmt";
import PickMap from "./PickMap";

export type EditorMode =
  | { kind: "new"; date: string; placement?: "scheduled" | "candidate"; preset?: "maps" | "guide" }
  | { kind: "edit"; id: string };

type PlaceMode = "keep" | "none" | "guide" | "custom";

/**
 * 予定の詳細編集（S-04 / S-05 / S-06）。全画面。
 * 下書き（Body）に対して操作し、確定した下書きを onDone で返す（端末への保存は予定管理の「保存」で行う）。
 */
export default function ItemEditor({
  body,
  mode,
  onDone,
  onClose,
}: {
  body: Body;
  mode: EditorMode;
  onDone: (next: Body, focusId: string) => void;
  onClose: () => void;
}) {
  const { lang } = useI18n();
  const { t: at } = useApp();
  const t = PT[lang];
  const orig = mode.kind === "edit" ? body.items.find((x) => x.id === mode.id) : undefined;
  const origSpot = orig?.placeId ? body.spots.find((s) => s.id === orig.placeId) : undefined;
  const locked = !!orig?.locked;

  const [titleJa, setTitleJa] = useState(orig?.title.ja ?? "");
  const [titleKo, setTitleKo] = useState(orig?.title.ko ?? "");
  const [date, setDate] = useState(orig?.date ?? (mode.kind === "new" ? mode.date : DAY_META[0].date));
  const [period, setPeriod] = useState<PeriodId>(orig?.period ?? "afternoon");
  const [periodTouched, setPeriodTouched] = useState(mode.kind === "edit");
  const [start, setStart] = useState(orig?.start ?? "");
  const [end, setEnd] = useState(orig?.end ?? "");
  const [category, setCategory] = useState<Category>(orig?.category ?? "sight");
  const [confirm, setConfirm] = useState<ConfirmKind>(orig?.confirm ?? "planned");
  const [noteJa, setNoteJa] = useState(orig?.note.ja ?? "");
  const [noteKo, setNoteKo] = useState(orig?.note.ko ?? "");
  const [position, setPosition] = useState<string>("end");
  const initialMode: PlaceMode =
    mode.kind === "new"
      ? mode.preset === "maps"
        ? "custom"
        : mode.preset === "guide"
          ? "guide"
          : "none"
      : origSpot
        ? "custom"
        : orig?.spotId
          ? "guide"
          : orig?.placeId
            ? "keep"
            : "none";
  const [placeMode, setPlaceMode] = useState<PlaceMode>(initialMode);
  const [guideId, setGuideId] = useState(orig?.spotId ?? "");
  const [mapsUrl, setMapsUrl] = useState(origSpot?.mapsUrl ?? "");
  const [lat, setLat] = useState(origSpot?.lat !== undefined ? String(origSpot.lat) : "");
  const [lon, setLon] = useState(origSpot?.lon !== undefined ? String(origSpot.lon) : "");
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const candidate = mode.kind === "new" ? mode.placement === "candidate" : orig?.placement === "candidate";

  const parsed = useMemo(() => (mapsUrl.trim() ? parseMapsUrl(mapsUrl) : null), [mapsUrl]);
  const readMaps = (v: string) => {
    setMapsUrl(v);
    const p = v.trim() ? parseMapsUrl(v) : null;
    if (p?.kind === "ok") {
      if (p.lat !== undefined && p.lon !== undefined) {
        setLat(String(p.lat));
        setLon(String(p.lon));
      }
      if (p.name && !titleJa.trim() && !titleKo.trim()) {
        if (lang === "ko") setTitleKo(p.name);
        else setTitleJa(p.name);
      }
    }
  };

  const dayItems = useMemo(
    () => body.items.filter((x) => x.placement === "scheduled" && x.date === date && x.id !== orig?.id).sort(byVisit),
    [body.items, date, orig?.id],
  );

  const err = (e: OpError) => setError(t.opError[e] ?? t.err.invalid);

  const save = () => {
    setError(null);
    const title = { ja: titleJa.slice(0, LIMITS.title), ko: titleKo.slice(0, LIMITS.title) };
    if (!title.ja.trim() && !title.ko.trim()) return err("name-required");
    let b: Body = body;
    let spotId: string | undefined;
    let placeId: string | undefined;
    if (placeMode === "keep") {
      spotId = orig?.spotId;
      placeId = orig?.placeId;
    } else if (placeMode === "guide") {
      if (!guideId) return err("name-required");
      spotId = guideId;
      placeId = placeForSpot(guideId);
    } else if (placeMode === "custom") {
      const hasLat = lat.trim() !== "";
      const hasLon = lon.trim() !== "";
      if (hasLat !== hasLon) return err("bad-coords");
      const la = hasLat ? Number(lat) : undefined;
      const lo = hasLon ? Number(lon) : undefined;
      if (hasLat && !(validLat(la) && validLon(lo))) return err("bad-coords");
      const url = mapsUrl.trim();
      if (url && !safeUrl(url, "maps")) return err("bad-url");
      const input = { name: title, category, ...(la !== undefined && lo !== undefined ? { lat: la, lon: lo } : {}), ...(url ? { mapsUrl: url } : {}) };
      // 同じ予定が使っている利用者の地点は置き換える（ほかの予定と共有していれば新しく作る）
      const shared = origSpot && body.items.some((x) => x.id !== orig?.id && x.placeId === origSpot.id);
      if (origSpot && !shared) {
        const r = addSpot({ ...b, spots: b.spots.filter((s) => s.id !== origSpot.id) }, input, origSpot.id);
        if (!r.ok) return err(r.error);
        b = { ...r.body, spots: r.body.spots };
        placeId = origSpot.id;
      } else {
        const r = addSpot(b, input, newId("u-"));
        if (!r.ok) return err(r.error);
        b = r.body;
        placeId = r.spot.id;
      }
    }
    const note = { ja: noteJa.slice(0, LIMITS.note), ko: noteKo.slice(0, LIMITS.note) };
    if (mode.kind === "new") {
      const id = newId("i-");
      // 位置が「おまかせ」で時刻があるときは、時刻の順になる位置に入れる（訪問順と時刻の食い違いを作らない）
      const auto = (): number | undefined => {
        if (!start) return undefined;
        const m = hm(start);
        const p0 = periodAt(m);
        const after = dayItems.findIndex((x) => periodRank(x.period) > periodRank(p0));
        const def = after < 0 ? dayItems.length : after;
        let lo = 0;
        dayItems.forEach((x, i) => {
          if (x.start && hm(x.start) <= m) lo = i + 1;
        });
        const hiI = dayItems.findIndex((x, i) => i >= lo && !!x.start && hm(x.start) > m);
        return Math.min(Math.max(def, lo), hiI < 0 ? dayItems.length : hiI);
      };
      const idx =
        position === "end"
          ? auto()
          : position === "first"
            ? 0
            : position === "last"
              ? dayItems.length
              : dayItems.findIndex((x) => x.id === position) + 1;
      const r = addItem(
        b,
        {
          title,
          note,
          date,
          ...(periodTouched || !start ? { period } : {}),
          ...(start ? { start } : {}),
          ...(end ? { end } : {}),
          category,
          confirm,
          ...(spotId ? { spotId } : {}),
          ...(placeId ? { placeId } : {}),
          placement: candidate ? "candidate" : "scheduled",
        },
        { id, index: idx },
      );
      if (!r.ok) return err(r.error);
      onDone(r.body, id);
    } else if (orig) {
      const patch: Parameters<typeof updateItem>[2] = { title, note, category, confirm, spotId, placeId };
      if (!locked) Object.assign(patch, { date, period, start: start || undefined, end: end || undefined });
      const r = updateItem(b, orig.id, patch);
      if (!r.ok) return err(r.error);
      // 使われなくなった利用者の地点を消す
      const used = new Set(r.body.items.map((x) => x.placeId));
      onDone({ ...r.body, spots: r.body.spots.filter((s) => used.has(s.id)) }, orig.id);
    }
  };

  const keepName = orig?.placeId ? getPlace(orig.placeId)?.name[lang] : undefined;
  const dates = DAY_META.map((d) => ({ id: d.date, label: dayLabel(d.date, lang) }));

  return (
    <FullScreen
      open
      onClose={onClose}
      title={mode.kind === "new" ? (candidate ? t.saveCandidate : t.newItem) : t.editItem}
      testId="item-editor"
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <Btn onClick={onClose}>{t.cancel}</Btn>
          <Btn primary onClick={save} testId="item-editor-done">
            {t.ok}
          </Btn>
        </div>
      }
    >
      <div className="space-y-5 px-4 pb-8 pt-4">
        {error && (
          <p role="alert" className="rounded-xl bg-vermilion/10 px-3 py-2 text-[13.5px] text-vermilion" data-testid="editor-error">
            {error}
          </p>
        )}
        {locked && (
          <p className="flex items-center gap-1.5 rounded-xl bg-ink-1/[0.05] px-3 py-2 text-[13px] text-ink-2" data-testid="editor-locked">
            <IconLock />
            {t.lockedHint}
          </p>
        )}

        <fieldset>
          <legend className="text-[12.5px] font-semibold text-ink-2">{t.name}</legend>
          <div className="mt-1 grid gap-2">
            <label className="block">
              <span className="text-[12px] text-ink-3">{t.nameJa}</span>
              <input className={inputCls} value={titleJa} maxLength={LIMITS.title} onChange={(e) => setTitleJa(e.target.value)} lang="ja" data-testid="title-ja" />
            </label>
            <label className="block">
              <span className="text-[12px] text-ink-3">{t.nameKo}</span>
              <input className={inputCls} value={titleKo} maxLength={LIMITS.title} onChange={(e) => setTitleKo(e.target.value)} lang="ko" data-testid="title-ko" />
            </label>
          </div>
          <p className="mt-1 text-[12px] text-ink-3">{t.nameHint}</p>
        </fieldset>

        {!candidate && (
          <>
            <div>
              <Label>{t.date}</Label>
              <Choice value={date} options={dates} onChange={setDate} disabled={locked} testId="field-date" label={t.date} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="f-start">{t.start}</Label>
                <input
                  id="f-start"
                  type="time"
                  className={inputCls}
                  value={start}
                  disabled={locked}
                  onChange={(e) => setStart(e.target.value)}
                  data-testid="field-start"
                />
              </div>
              <div>
                <Label htmlFor="f-end">{t.end}</Label>
                <input id="f-end" type="time" className={inputCls} value={end} disabled={locked} onChange={(e) => setEnd(e.target.value)} data-testid="field-end" />
              </div>
            </div>
            {!locked && (start || end) && (
              <button
                type="button"
                className="press -mt-3 min-h-11 text-[13px] font-medium text-ink-2 underline underline-offset-2"
                onClick={() => {
                  setStart("");
                  setEnd("");
                }}
              >
                {t.clearTime}
              </button>
            )}
            <div>
              <Label>{t.period}</Label>
              <Choice
                value={period}
                options={PERIODS.map((p) => ({ id: p, label: at.periods[p] }))}
                onChange={(v) => {
                  setPeriod(v);
                  setPeriodTouched(true);
                }}
                disabled={locked}
                testId="field-period"
                label={t.period}
              />
            </div>
            {mode.kind === "new" && (
              <div>
                <Label htmlFor="f-pos">{t.position}</Label>
                <select id="f-pos" className={inputCls} value={position} onChange={(e) => setPosition(e.target.value)} data-testid="field-position">
                  <option value="end">{t.positionAuto}</option>
                  <option value="last">{t.last}</option>
                  <option value="first">{t.first}</option>
                  {dayItems.map((x) => (
                    <option key={x.id} value={x.id}>
                      {t.after(itemName(x, lang))}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </>
        )}

        <div>
          <Label>{t.categoryLabel}</Label>
          <Choice value={category} options={CATEGORIES.map((c) => ({ id: c, label: t.category[c] }))} onChange={setCategory} testId="field-category" label={t.categoryLabel} />
        </div>
        <div>
          <Label>{t.confirmLabel}</Label>
          <Choice
            value={confirm}
            options={(["confirmed", "planned", "flexible"] as const).map((c) => ({ id: c, label: t.status[c] }))}
            onChange={setConfirm}
            testId="field-confirm"
            label={t.confirmLabel}
          />
        </div>

        <fieldset>
          <legend className="text-[12.5px] font-semibold text-ink-2">{t.place}</legend>
          <Choice
            value={placeMode}
            options={[
              ...(orig?.placeId && !origSpot && !orig.spotId ? [{ id: "keep" as const, label: keepName ?? t.place }] : []),
              { id: "none" as const, label: t.placeNone },
              { id: "guide" as const, label: t.placeGuide },
              { id: "custom" as const, label: t.placeCustom },
            ]}
            onChange={setPlaceMode}
            testId="field-place-mode"
            label={t.place}
          />
          {placeMode === "guide" && (
            <select className={`${inputCls} mt-2`} value={guideId} onChange={(e) => setGuideId(e.target.value)} aria-label={t.placeGuide} data-testid="field-guide">
              <option value="">—</option>
              {SPOTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name[lang]}
                </option>
              ))}
            </select>
          )}
          {placeMode === "custom" && (
            <div className="mt-2 space-y-3">
              <div>
                <Label htmlFor="f-maps">{t.mapsUrl}</Label>
                <input
                  id="f-maps"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  className={inputCls}
                  value={mapsUrl}
                  placeholder="https://www.google.com/maps/…"
                  onChange={(e) => readMaps(e.target.value)}
                  data-testid="field-maps"
                />
                <p className="mt-1 text-[12px] leading-relaxed text-ink-3" data-testid="maps-result">
                  {!parsed
                    ? t.mapsUrlHint
                    : parsed.kind === "bad"
                      ? t.mapsBad
                      : parsed.kind === "short"
                        ? t.mapsShort
                        : parsed.lat !== undefined && parsed.lon !== undefined
                          ? `${t.mapsFound(parsed.lat.toFixed(5), parsed.lon.toFixed(5))}${parsed.name ? ` · ${t.mapsName(parsed.name)}` : ""}`
                          : t.mapsNoCoord}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="f-lat">{t.lat}</Label>
                  <input id="f-lat" inputMode="decimal" className={inputCls} value={lat} onChange={(e) => setLat(e.target.value.trim())} data-testid="field-lat" />
                </div>
                <div>
                  <Label htmlFor="f-lon">{t.lon}</Label>
                  <input id="f-lon" inputMode="decimal" className={inputCls} value={lon} onChange={(e) => setLon(e.target.value.trim())} data-testid="field-lon" />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Btn onClick={() => setPicking(true)} testId="open-pick-map">
                  {t.pickOnMap}
                </Btn>
                {(lat || lon) && (
                  <Btn
                    onClick={() => {
                      setLat("");
                      setLon("");
                    }}
                  >
                    {t.coordsClear}
                  </Btn>
                )}
              </div>
              {!lat && !lon && <p className="text-[12px] text-ink-3">{t.noPin}</p>}
            </div>
          )}
        </fieldset>

        <fieldset>
          <legend className="text-[12.5px] font-semibold text-ink-2">{t.note}</legend>
          <div className="mt-1 grid gap-2">
            <label className="block">
              <span className="text-[12px] text-ink-3">{t.nameJa}</span>
              <textarea className={`${inputCls} min-h-20 py-2`} value={noteJa} maxLength={LIMITS.note} onChange={(e) => setNoteJa(e.target.value)} lang="ja" data-testid="note-ja" />
            </label>
            <label className="block">
              <span className="text-[12px] text-ink-3">{t.nameKo}</span>
              <textarea className={`${inputCls} min-h-20 py-2`} value={noteKo} maxLength={LIMITS.note} onChange={(e) => setNoteKo(e.target.value)} lang="ko" data-testid="note-ko" />
            </label>
          </div>
          <p className="mt-1 text-[12px] text-ink-3" data-testid="note-caution">
            {t.noteHint}
          </p>
        </fieldset>
      </div>
      {picking && (
        <PickMap
          lat={lat && lon && validLat(Number(lat)) && validLon(Number(lon)) ? Number(lat) : undefined}
          lon={lat && lon && validLat(Number(lat)) && validLon(Number(lon)) ? Number(lon) : undefined}
          onPick={(la, lo) => {
            setLat(String(la));
            setLon(String(lo));
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </FullScreen>
  );
}

