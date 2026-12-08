"use client";

import { useState } from "react";
import BottomSheet from "@/components/app/BottomSheet";
import { useI18n } from "@/i18n/I18nProvider";
import { PT } from "@/i18n/planner";
import { setState, toCandidate, updateItem } from "@/lib/plan/ops";
import { resolvedTimes } from "@/lib/plan/select";
import { canWrite, useTrip } from "@/lib/plan/store";
import { quickApply } from "./actions";
import { openEditor } from "./bus";
import { dayLabel, itemName, timeText } from "./fmt";
import { Btn, Confirm, IconLock, inputCls, Label } from "./ui";

/**
 * クイック編集（S-03）。日程・LIVE の予定から開くボトムシート。
 * 1 つの操作をその場で保存する（取り消しつきのお知らせを出す）。詳細は予定管理の全画面で。
 */
export default function QuickSheet({ itemId, onClose }: { itemId: string; onClose: () => void }) {
  const { lang } = useI18n();
  const t = PT[lang];
  const s = useTrip();
  const it = s.plan.items.find((x) => x.id === itemId);
  const times = it ? resolvedTimes(it, s.priv) : {};
  const [start, setStart] = useState(it?.start ?? "");
  const [end, setEnd] = useState(it?.end ?? "");
  const [ask, setAsk] = useState<null | "cancel">(null);
  const writable = canWrite(s);
  if (!it) return null;
  const name = itemName(it, lang);
  const run = (ok: boolean) => ok && onClose();
  const timeChanged = (start || "") !== (it.start ?? "") || (end || "") !== (it.end ?? "");

  return (
    <BottomSheet open onClose={onClose} labelledBy="quick-title" testId="quick-sheet">
      <div className="px-5 pt-7">
        <p className="text-[12.5px] text-ink-3">
          {it.placement === "candidate" ? t.candidates : dayLabel(it.date, lang)}
          {timeText(times.start, times.end) && <span className="font-latin ml-2 font-semibold text-ink-2">{timeText(times.start, times.end)}</span>}
        </p>
        <h2 id="quick-title" className="mt-0.5 flex items-center gap-2 text-[19px] font-semibold leading-snug">
          {name}
          {it.locked && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ink-1/[0.06] px-2 py-0.5 text-[12px] font-medium text-ink-2" data-testid="quick-locked">
              <IconLock />
              {t.locked}
            </span>
          )}
        </h2>
        <p className="mt-1 text-[13px] text-ink-2" data-testid="quick-state">
          {t.state[it.state]}
        </p>
        {!writable && <p className="mt-2 text-[13px] text-vermilion">{t.err.blocked}</p>}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Btn
            primary={it.state !== "completed"}
            disabled={!writable || it.state === "cancelled"}
            onClick={() => run(quickApply((b) => setState(b, it.id, it.state === "completed" ? "pending" : "completed"), lang, it.state === "completed" ? t.uncompletedMsg : t.completedMsg))}
            testId="quick-complete"
          >
            {it.state === "completed" ? t.uncomplete : t.complete}
          </Btn>
          <Btn
            disabled={!writable || it.locked || it.state === "completed"}
            onClick={() =>
              it.state === "cancelled" ? run(quickApply((b) => setState(b, it.id, "pending"), lang, t.uncancelledMsg)) : setAsk("cancel")
            }
            testId="quick-cancel"
          >
            {it.state === "cancelled" ? t.uncancel : t.cancelItem}
          </Btn>
        </div>

        {/* 時刻（新幹線の時刻は非公開情報の画面で変える） */}
        {it.placement === "scheduled" && !it.privateRef && (
          <div className="mt-5" data-testid="quick-time">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="q-start">{t.start}</Label>
                <input id="q-start" type="time" className={inputCls} value={start} disabled={it.locked || !writable} onChange={(e) => setStart(e.target.value)} data-testid="quick-start" />
              </div>
              <div>
                <Label htmlFor="q-end">{t.end}</Label>
                <input id="q-end" type="time" className={inputCls} value={end} disabled={it.locked || !writable} onChange={(e) => setEnd(e.target.value)} data-testid="quick-end" />
              </div>
            </div>
            {it.locked ? (
              <p className="mt-1.5 text-[12.5px] text-ink-3">{t.lockedHint}</p>
            ) : (
              <Btn
                className="mt-2 w-full"
                primary
                disabled={!timeChanged || !writable}
                onClick={() => run(quickApply((b) => updateItem(b, it.id, { start: start || undefined, end: end || undefined }), lang, t.timeSavedMsg))}
                testId="quick-time-save"
              >
                {t.changeTime}
              </Btn>
            )}
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          {it.placement === "scheduled" && (
            <Btn
              disabled={!writable}
              onClick={() => {
                onClose();
                openEditor({ kind: "shift", itemId: it.id });
              }}
              testId="quick-shift"
            >
              {t.shift}
            </Btn>
          )}
          {it.placement === "scheduled" && (
            <Btn disabled={!writable || it.locked} onClick={() => run(quickApply((b) => toCandidate(b, it.id), lang, t.candidateMsg))} testId="quick-candidate">
              {t.toCandidate}
            </Btn>
          )}
          <Btn
            className="col-span-2"
            onClick={() => {
              onClose();
              openEditor({ kind: "planner", date: it.placement === "scheduled" ? it.date : undefined, itemId: it.id, tab: it.placement === "candidate" ? "candidates" : undefined });
            }}
            testId="quick-details"
          >
            {t.details}
          </Btn>
        </div>
      </div>
      <Confirm
        open={ask === "cancel"}
        title={t.cancelTitle}
        body={t.cancelBody}
        ok={t.cancelItem}
        cancel={t.back}
        danger
        onOk={() => {
          setAsk(null);
          run(quickApply((b) => setState(b, it.id, "cancelled"), lang, t.cancelledMsg));
        }}
        onCancel={() => setAsk(null)}
        testId="quick-cancel-confirm"
      />
    </BottomSheet>
  );
}
