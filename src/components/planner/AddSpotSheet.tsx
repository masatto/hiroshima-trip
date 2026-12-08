"use client";

import { useState } from "react";
import BottomSheet from "@/components/app/BottomSheet";
import { getSpot } from "@/data/spots";
import { useApp } from "@/i18n/app";
import { PT } from "@/i18n/planner";
import { addItem, placeForSpot } from "@/lib/plan/ops";
import { newId } from "@/lib/plan/repo";
import { DAY_META } from "@/lib/plan/select";
import { canWrite, useTrip } from "@/lib/plan/store";
import { PERIODS, type PeriodId } from "@/lib/plan/types";
import { quickApply } from "./actions";
import { dayLabel } from "./fmt";
import { Btn, Choice, inputCls, Label } from "./ui";

/**
 * ガイド・地図の詳細から「予定に追加」「候補に保存」（S-08）。
 * 日付・時間帯（任意で時刻）を選んで、その場で保存する（取り消しつき）。
 */
export default function AddSpotSheet({ spotId, placeId, candidate, onClose }: { spotId: string; placeId?: string; candidate?: boolean; onClose: () => void }) {
  const { lang, t: at } = useApp();
  const t = PT[lang];
  const s = useTrip();
  const spot = getSpot(spotId);
  const [date, setDate] = useState(DAY_META[0].date);
  const [period, setPeriod] = useState<PeriodId>("afternoon");
  const [start, setStart] = useState("");
  if (!spot) return null;
  const add = () => {
    const ok = quickApply(
      (b) =>
        addItem(
          b,
          {
            title: { ja: spot.name.ja, ko: spot.name.ko },
            date: candidate ? DAY_META[0].date : date,
            ...(candidate ? {} : start ? { start } : { period }),
            spotId,
            ...(placeId ?? placeForSpot(spotId) ? { placeId: placeId ?? placeForSpot(spotId) } : {}),
            placement: candidate ? "candidate" : "scheduled",
          },
          { id: newId("i-") },
        ),
      lang,
      candidate ? t.candidateAddedMsg : t.addedMsg,
    );
    if (ok) onClose();
  };
  return (
    <BottomSheet open onClose={onClose} labelledBy="add-spot-title" testId="add-spot-sheet">
      <div className="px-5 pt-7">
        <p className="text-[12.5px] text-ink-3">{candidate ? t.saveCandidate : t.addToPlan}</p>
        <h2 id="add-spot-title" className="mt-0.5 text-[19px] font-semibold">
          {spot.name[lang]}
        </h2>
        {!canWrite(s) && <p className="mt-2 text-[13px] text-vermilion">{t.err.blocked}</p>}
        {!candidate && (
          <div className="mt-4 space-y-4">
            <div>
              <Label>{t.chooseDay}</Label>
              <Choice value={date} options={DAY_META.map((d) => ({ id: d.date, label: dayLabel(d.date, lang) }))} onChange={setDate} testId="add-date" label={t.chooseDay} />
            </div>
            <div>
              <Label>{t.period}</Label>
              <Choice
                value={period}
                options={PERIODS.map((p) => ({ id: p, label: at.periods[p] }))}
                onChange={setPeriod}
                disabled={!!start}
                testId="add-period"
                label={t.period}
              />
            </div>
            <div>
              <Label htmlFor="add-start">
                {t.start}
              </Label>
              <input id="add-start" type="time" className={inputCls} value={start} onChange={(e) => setStart(e.target.value)} data-testid="add-start" />
            </div>
          </div>
        )}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Btn onClick={onClose}>{t.cancel}</Btn>
          <Btn primary onClick={add} disabled={!canWrite(s)} testId="add-spot-ok">
            {candidate ? t.saveCandidate : t.addToPlan}
          </Btn>
        </div>
      </div>
    </BottomSheet>
  );
}
