"use client";

import { useMemo, useState } from "react";
import BottomSheet from "@/components/app/BottomSheet";
import { useI18n } from "@/i18n/I18nProvider";
import { PT } from "@/i18n/planner";
import { applyShift, previewShift, type Body } from "@/lib/plan/ops";
import { Btn, Confirm, inputCls, Label } from "./ui";
import { itemName, timeText } from "./fmt";

const PRESETS = [-30, -15, 15, 30, 45, 60];

/**
 * 後続の予定をまとめてずらす（S-07）。
 * 同じ日・指定した予定以降だけ。ロック中・完了・中止・候補・時刻なし・日付をまたぐものは変えない。
 * 変更前後を確認してから保存する。ロック中の予定と重なるときは確認を出す。
 */
export default function ShiftSheet({
  body,
  itemId,
  onApply,
  onClose,
}: {
  body: Body;
  itemId: string;
  onApply: (next: Body) => void;
  onClose: () => void;
}) {
  const { lang } = useI18n();
  const t = PT[lang];
  const [minutes, setMinutes] = useState(15);
  const [custom, setCustom] = useState("");
  const [warn, setWarn] = useState(false);
  const from = body.items.find((x) => x.id === itemId);
  const pv = useMemo(() => previewShift(body, itemId, minutes), [body, itemId, minutes]);
  const nameOf = (id: string) => {
    const it = body.items.find((x) => x.id === id);
    return it ? itemName(it, lang) : id;
  };
  const apply = () => {
    if (!pv || pv.changes.length === 0) return;
    if (pv.conflicts.length > 0 && !warn) {
      setWarn(true);
      return;
    }
    setWarn(false);
    onApply(applyShift(body, pv));
  };

  return (
    <BottomSheet open onClose={onClose} labelledBy="shift-title" testId="shift-sheet">
      <div className="px-5 pt-7">
        <h2 id="shift-title" className="text-[18px] font-semibold">
          {t.shiftTitle}
        </h2>
        {from && <p className="mt-1 text-[13px] text-ink-2">{t.shiftLead(itemName(from, lang))}</p>}

        <div className="mt-4 flex flex-wrap gap-1.5" role="radiogroup" aria-label={t.minutes} data-testid="shift-presets">
          {PRESETS.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={minutes === m && !custom}
              onClick={() => {
                setCustom("");
                setMinutes(m);
              }}
              className={`press font-latin min-h-11 min-w-[3.6rem] rounded-full px-3 text-[14px] font-semibold ${
                minutes === m && !custom ? "bg-ink-1 text-white" : "border border-hair bg-surface"
              }`}
              data-value={m}
            >
              {m > 0 ? `+${m}` : m}
              {t.minutes}
            </button>
          ))}
        </div>
        <div className="mt-3">
          <Label htmlFor="shift-custom">
            {t.custom}（{t.earlier}: −, {t.later}: +）
          </Label>
          <input
            id="shift-custom"
            inputMode="numeric"
            className={inputCls}
            value={custom}
            placeholder="+20 / -10"
            onChange={(e) => {
              const v = e.target.value.replace(/[^\d-]/g, "").slice(0, 5);
              setCustom(v);
              const n = Number(v);
              if (v && v !== "-" && Number.isInteger(n) && Math.abs(n) <= 720) setMinutes(n);
            }}
            data-testid="shift-custom"
          />
        </div>

        <h3 className="mt-5 text-[13px] font-semibold text-ink-2">{t.preview}</h3>
        <ul className="mt-1.5 divide-y divide-hair rounded-2xl border border-hair bg-surface" data-testid="shift-preview">
          {pv && pv.changes.length === 0 && <li className="px-3.5 py-3 text-[13.5px] text-ink-2">{t.noChange}</li>}
          {pv?.changes.map((c) => (
            <li key={c.id} className="flex items-baseline gap-2 px-3.5 py-2.5 text-[14px]" data-testid="shift-change">
              <span className="min-w-0 flex-1 truncate font-medium">{nameOf(c.id)}</span>
              <span className="font-latin flex-none text-ink-3 line-through">{timeText(c.before.start, c.before.end)}</span>
              <span className="flex-none text-ink-3" aria-hidden>
                →
              </span>
              <span className="font-latin flex-none font-semibold">{timeText(c.after.start, c.after.end)}</span>
            </li>
          ))}
          {pv?.skipped.map((s) => (
            <li key={s.id} className="flex items-baseline gap-2 px-3.5 py-2.5 text-[13px] text-ink-2" data-testid="shift-skipped" data-reason={s.reason}>
              <span className="min-w-0 flex-1 truncate">{nameOf(s.id)}</span>
              <span className="flex-none">{t.skipped[s.reason]}</span>
            </li>
          ))}
        </ul>
        {pv && pv.conflicts.length > 0 && (
          <ul className="mt-2 space-y-1 text-[13px] text-vermilion" data-testid="shift-conflicts">
            {pv.conflicts.map((c) => (
              <li key={c.id + c.lockedId}>⚠ {t.conflict(nameOf(c.id), nameOf(c.lockedId))}</li>
            ))}
          </ul>
        )}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Btn onClick={onClose}>{t.cancel}</Btn>
          <Btn primary onClick={apply} disabled={!pv || pv.changes.length === 0} testId="shift-apply">
            {t.apply}
          </Btn>
        </div>
      </div>
      <Confirm
        open={warn}
        title={t.warnTitle}
        body={pv?.conflicts.map((c) => t.conflict(nameOf(c.id), nameOf(c.lockedId))).join("\n")}
        ok={t.saveAnyway}
        cancel={t.fix}
        onOk={apply}
        onCancel={() => setWarn(false)}
        testId="shift-warn"
      />
    </BottomSheet>
  );
}
