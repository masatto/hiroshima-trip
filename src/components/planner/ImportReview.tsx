"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { PT } from "@/i18n/planner";
import { decodePayload, diffPlans, parseShareText, relation, type Decoded, type DiffEntry, type Relation } from "@/lib/plan/share";
import { getTripState, importPlan, setPrivate, useTrip } from "@/lib/plan/store";
import { saveErrorText } from "./actions";
import { toast } from "./bus";
import { Btn, Confirm, FullScreen, IconLock } from "./ui";

/**
 * 共有された計画の確認（S-12）。
 * 復号 → 検証 → 差分の表示まではこの画面だけで行い、「上書き」を押すまで保存しない。
 * 新旧・競合は端末の時刻ではなくリビジョンの系譜で判定し、自動で合わせない。
 */
export default function ImportReview({ payload, source, onClose }: { payload: string; source: "link" | "file"; onClose: () => void }) {
  const { lang } = useI18n();
  const t = PT[lang];
  const s = useTrip();
  const [dec, setDec] = useState<Decoded | null>(null);
  const [withPrivate, setWithPrivate] = useState(true);
  const [ask, setAsk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (source === "link" ? decodePayload(payload) : Promise.resolve(parseShareText(payload))).then((d) => alive && setDec(d));
    return () => {
      alive = false;
    };
  }, [payload, source]);

  const rel: Relation | null = dec?.ok ? relation(s.plan, dec.plan) : null;
  const diff: DiffEntry[] = dec?.ok ? diffPlans(s.plan, dec.plan, { local: s.priv, incoming: dec.priv }) : [];
  const risky = rel === "incoming-older" || rel === "diverged" || rel === "unknown";
  const planChanged = rel !== null && rel !== "same" && rel !== "same-content";
  // 計画が同じでも、非公開情報だけ取り込めるようにする
  const privChanged = diff.some((e) => e.kind === "private");
  const canApply = planChanged || (privChanged && withPrivate);

  const apply = () => {
    if (!dec?.ok) return;
    setError(null);
    // 端末の今の計画は履歴に残してから置き換える（importPlan）
    if (planChanged) {
      const r = importPlan(dec.plan);
      if (!r.ok) {
        setError(saveErrorText(r, lang));
        return;
      }
    }
    // 非公開情報は、含まれていて取り込むと選んだときだけ置き換える（含まれていなければ端末の登録はそのまま）
    if (dec.priv && withPrivate) setPrivate({ ...dec.priv, updatedAt: new Date().toISOString() });
    toast({ text: t.saved });
    onClose();
  };

  const val = (e: DiffEntry, v?: string) => {
    if (v === undefined) return "";
    if (e.kind === "state") return t.state[v as keyof typeof t.state] ?? v;
    if (e.kind === "confirm") return t.status[v as keyof typeof t.status] ?? v;
    if (e.kind === "lock") return v === "true" ? t.locked : "—";
    if (e.kind === "date") return v.replace("-", "/");
    return v;
  };

  return (
    <FullScreen
      open
      onClose={onClose}
      title={t.importTitle}
      testId="import-review"
      footer={
        dec?.ok && (planChanged || privChanged) ? (
          <div className="grid grid-cols-2 gap-2.5">
            <Btn onClick={onClose} testId="import-keep">
              {t.importKeep}
            </Btn>
            <Btn
              primary
              disabled={!canApply || getTripState().status === "corrupt" || getTripState().status === "unsupported"}
              onClick={() => (risky && planChanged ? setAsk(true) : apply())}
              testId="import-apply"
            >
              {t.importApply}
            </Btn>
          </div>
        ) : (
          <Btn className="w-full" onClick={onClose} testId="import-close">
            {t.close}
          </Btn>
        )
      }
    >
      <div className="space-y-4 px-4 pb-10 pt-4" data-testid="import-body">
        {!dec && <p className="text-[14px] text-ink-2">…</p>}
        {dec && !dec.ok && (
          <p role="alert" className="rounded-xl bg-vermilion/10 px-3 py-2.5 text-[14px] text-vermilion" data-testid="import-error" data-error={dec.error}>
            {t.importError[dec.error] ?? t.importError.invalid}
          </p>
        )}
        {dec?.ok && (
          <>
            <p className="text-[14px] leading-relaxed text-ink-2">{t.importLead}</p>
            {rel === "same" || rel === "same-content" ? (
              <p className="rounded-xl bg-ink-1/[0.05] px-3 py-2.5 text-[14px]" data-testid="import-same">
                {t.importSame}
              </p>
            ) : (
              <p
                className={`rounded-xl px-3 py-2.5 text-[13.5px] leading-relaxed ${risky ? "bg-vermilion/10 text-vermilion" : "bg-ink-1/[0.05] text-ink-2"}`}
                data-testid="import-relation"
                data-relation={rel ?? ""}
              >
                {rel === "incoming-newer" ? t.importNewer : rel === "incoming-older" ? t.importOlder : rel === "diverged" ? t.importConflict : t.importUnknown}
              </p>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-vermilion/10 px-3 py-2 text-[13.5px] text-vermilion">
                {error}
              </p>
            )}
            {diff.length > 0 && (
              <section>
                <h3 className="text-[13px] font-semibold text-ink-2" data-testid="import-count">
                  {t.diff.count(diff.length)}
                </h3>
                <ul className="mt-1.5 divide-y divide-hair rounded-2xl border border-hair bg-surface" data-testid="import-diff">
                  {diff.map((e, i) => (
                    <li key={`${e.kind}-${e.id}-${i}`} className="px-3.5 py-2.5 text-[13.5px]" data-kind={e.kind} data-testid="diff-entry">
                      <span className="flex items-center gap-1.5">
                        <span className="flex-none rounded-full bg-ink-1/[0.06] px-1.5 text-[11.5px] font-semibold">{t.diff[e.kind]}</span>
                        {e.kind !== "private" && <span className="min-w-0 truncate font-medium">{e.title[lang]}</span>}
                        {e.kind === "private" && <span className="min-w-0 truncate">{t.importPrivate}</span>}
                        {e.locked && (
                          <span className="ml-auto flex flex-none items-center gap-1 text-[11.5px] text-vermilion" title={t.diff.lockedChange}>
                            <IconLock />
                          </span>
                        )}
                      </span>
                      {(e.before !== undefined || e.after !== undefined) && e.kind !== "spot" && (
                        <span className="font-latin mt-0.5 block text-[12.5px] text-ink-2">
                          {e.before !== undefined && <span className="text-ink-3 line-through">{val(e, e.before)}</span>}
                          {e.before !== undefined && e.after !== undefined && " → "}
                          {e.after !== undefined && <span className="font-semibold text-ink-1">{val(e, e.after)}</span>}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {dec.priv ? (
              <label className="flex min-h-11 items-start gap-3 rounded-2xl border border-hair p-3">
                <input type="checkbox" className="mt-0.5 h-5 w-5 flex-none" checked={withPrivate} onChange={(e) => setWithPrivate(e.target.checked)} data-testid="import-private" />
                <span className="text-[13.5px] leading-relaxed">{t.importPrivate}</span>
              </label>
            ) : (
              <p className="text-[12.5px] text-ink-3" data-testid="import-no-private">
                {t.importPrivateKeep}
              </p>
            )}
            {rel !== "same" && rel !== "same-content" && <p className="text-[12.5px] text-ink-3">{t.importHistoryNote}</p>}
          </>
        )}
      </div>
      <Confirm
        open={ask}
        title={t.warnTitle}
        body={`${rel === "incoming-older" ? t.importOlder : rel === "diverged" ? t.importConflict : t.importUnknown} ${t.importHistoryNote}`}
        ok={t.importApply}
        cancel={t.importKeep}
        danger
        onOk={() => {
          setAsk(false);
          apply();
        }}
        onCancel={() => setAsk(false)}
        testId="confirm-import"
      />
    </FullScreen>
  );
}
