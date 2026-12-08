"use client";

import { useRef, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { PT } from "@/i18n/planner";
import { MAX_JSON } from "@/lib/plan/share";
import { resetToInitial, restoreHistory, useTrip } from "@/lib/plan/store";
import { saveErrorText } from "./actions";
import { openEditor, toast } from "./bus";
import { downloadPlan, readFileText } from "./file";
import { stamp } from "./fmt";
import { Btn, Confirm, FullScreen } from "./ui";

/**
 * 変更履歴（S-10）。保存のたびに直前の計画を 10 件まで残す。
 * 復元・初期化しても今の計画は履歴に残る。非公開情報・言語設定は変えない。
 */
export default function HistorySheet({ onClose }: { onClose: () => void }) {
  const { lang } = useI18n();
  const t = PT[lang];
  const { plan, history } = useTrip();
  const [ask, setAsk] = useState<null | { kind: "restore"; id: string } | { kind: "reset" }>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scheduled = (p: typeof plan) => p.items.filter((x) => x.placement === "scheduled").length;

  return (
    <FullScreen open onClose={onClose} title={t.historyTitle} testId="history-sheet">
      <div className="space-y-4 px-4 pb-10 pt-4">
        <p className="text-[13.5px] leading-relaxed text-ink-2">{t.historyLead}</p>
        <ol className="divide-y divide-hair rounded-2xl border border-hair bg-surface" data-testid="history-list">
          <li className="px-3.5 py-3">
            <p className="text-[14px] font-semibold">{t.current}</p>
            <p className="font-latin text-[12.5px] text-ink-3">
              {stamp(plan.updatedAt)} · {t.itemsCount(scheduled(plan))}
            </p>
          </li>
          {history.length === 0 && <li className="px-3.5 py-3 text-[13.5px] text-ink-2">{t.historyEmpty}</li>}
          {history.map((h) => (
            <li key={h.id} className="flex items-center gap-3 px-3.5 py-2.5" data-testid="history-entry" data-reason={h.reason}>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-medium">{t.replacedBy(t.reason[h.reason])}</p>
                <p className="font-latin text-[12.5px] text-ink-3">
                  {stamp(h.at)} · {t.itemsCount(scheduled(h.plan))}
                </p>
              </div>
              <Btn onClick={() => setAsk({ kind: "restore", id: h.id })} testId="history-restore">
                {t.restoreThis}
              </Btn>
            </li>
          ))}
        </ol>
        <Btn danger className="w-full" onClick={() => setAsk({ kind: "reset" })} testId="history-reset">
          {t.resetInitial}
        </Btn>
        <div className="grid grid-cols-2 gap-2 border-t border-hair pt-4">
          <Btn onClick={() => downloadPlan(plan)} testId="history-export">
            {t.download}
          </Btn>
          <Btn onClick={() => fileRef.current?.click()}>{t.importFile}</Btn>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              const text = await readFileText(f, MAX_JSON);
              if (text === null) return toast({ text: t.importError.size, tone: "error" });
              onClose();
              openEditor({ kind: "import", payload: text, source: "file" });
            }}
          />
        </div>
      </div>
      <Confirm
        open={!!ask}
        title={ask?.kind === "reset" ? t.resetTitle : t.restoreTitle}
        body={ask?.kind === "reset" ? t.resetBody : t.restoreBody}
        ok={ask?.kind === "reset" ? t.resetInitial : t.restoreThis}
        cancel={t.cancel}
        danger={ask?.kind === "reset"}
        onOk={() => {
          if (!ask) return;
          const r = ask.kind === "reset" ? resetToInitial() : restoreHistory(ask.id);
          setAsk(null);
          if (!r.ok) return toast({ text: saveErrorText(r, lang), tone: "error" });
          toast({ text: ask.kind === "reset" ? t.resetDone : t.restoredHistory });
        }}
        onCancel={() => setAsk(null)}
        testId="confirm-history"
      />
    </FullScreen>
  );
}
