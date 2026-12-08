"use client";

import { useI18n } from "@/i18n/I18nProvider";
import { PT } from "@/i18n/planner";
import { useTrip } from "@/lib/plan/store";
import { quickApply } from "./actions";
import ShiftSheet from "./ShiftSheet";

/** LIVE・クイック編集から開いた「後続を調整」：確認した内容をその場で保存する（取り消しつき） */
export default function ShiftHost({ itemId, onClose }: { itemId: string; onClose: () => void }) {
  const { lang } = useI18n();
  const { plan } = useTrip();
  return (
    <ShiftSheet
      body={{ items: plan.items, spots: plan.spots }}
      itemId={itemId}
      onClose={onClose}
      onApply={(next) => {
        if (quickApply(() => ({ ok: true, body: next }), lang, PT[lang].saved)) onClose();
      }}
    />
  );
}
