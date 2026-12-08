"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { PT } from "@/i18n/planner";
import { browserKV, readCorrupt } from "@/lib/plan/repo";
import { readImportHash } from "@/lib/plan/share";
import { discardBroken, useTrip } from "@/lib/plan/store";
import { EDITOR_EVENT, TOAST_EVENT, type EditorTarget, type Toast } from "./bus";
import { Confirm } from "./ui";

// 編集画面は開いたときに読み込む（通常の表示を重くしない）
const Planner = dynamic(() => import("./Planner"), { ssr: false });
const QuickSheet = dynamic(() => import("./QuickSheet"), { ssr: false });
const ShiftHost = dynamic(() => import("./ShiftHost"), { ssr: false });
const AddSpotSheet = dynamic(() => import("./AddSpotSheet"), { ssr: false });
const ShareSheet = dynamic(() => import("./ShareSheet"), { ssr: false });
const HistorySheet = dynamic(() => import("./HistorySheet"), { ssr: false });
const PrivateSheet = dynamic(() => import("./PrivateSheet"), { ssr: false });
const ImportReview = dynamic(() => import("./ImportReview"), { ssr: false });

/**
 * 予定編集の画面をまとめて表示する（page.tsx に 1 つだけ置く）。
 * - openEditor() の合図で各画面を開く（予定管理は下、その上にシート）
 * - お知らせ（取り消しつき）を表示する
 * - 共有リンク（#import=…）を開いたら確認画面へ。リンクを開いただけでは計画を変えない。読み取ったらアドレスから消す
 * - 保存データが壊れている・新しすぎるときの案内
 */
export default function PlannerHost() {
  const { lang } = useI18n();
  const t = PT[lang];
  const s = useTrip();
  const [planner, setPlanner] = useState<Extract<EditorTarget, { kind: "planner" }> | null>(null);
  const [overlay, setOverlay] = useState<Exclude<EditorTarget, { kind: "planner" }> | null>(null);
  const [note, setNote] = useState<(Toast & { id: number }) | null>(null);
  const [brokenSeen, setBrokenSeen] = useState(false);
  const toastRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onEditor = (e: Event) => {
      const d = (e as CustomEvent<EditorTarget>).detail;
      if (d.kind === "planner") setPlanner(d);
      else setOverlay(d);
    };
    let n = 0;
    const onToast = (e: Event) => setNote({ ...(e as CustomEvent<Toast>).detail, id: ++n });
    window.addEventListener(EDITOR_EVENT, onEditor);
    window.addEventListener(TOAST_EVENT, onToast);
    // 共有リンク：アドレスの #import= を読み取ってすぐ消す（履歴・再読み込みで再び取り込まないように）
    const readHash = () => {
      const payload = readImportHash(location.hash);
      if (!payload) return;
      history.replaceState(null, "", location.pathname + location.search);
      setOverlay({ kind: "import", payload, source: "link" });
    };
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => {
      window.removeEventListener(EDITOR_EVENT, onEditor);
      window.removeEventListener(TOAST_EVENT, onToast);
      window.removeEventListener("hashchange", readHash);
    };
  }, []);

  // お知らせはダイアログより手前に出す（popover の最上位レイヤー）。数秒で消える
  useEffect(() => {
    const el = toastRef.current as (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void }) | null;
    if (!el) return;
    if (!note) {
      try {
        el.hidePopover?.();
      } catch {
        /* noop */
      }
      return;
    }
    // 下のナビ（日付・タブ）に重ならない高さに出す
    const dock = document.querySelector<HTMLElement>('[data-testid="dock"]');
    const top = dock?.getBoundingClientRect().top;
    el.style.bottom = top !== undefined && top < innerHeight ? `${Math.max(16, innerHeight - top + 8)}px` : "";
    try {
      el.hidePopover?.();
      el.showPopover?.();
    } catch {
      /* popover 非対応：固定表示のまま */
    }
    const h = setTimeout(() => setNote(null), note.undo ? 6000 : 3200);
    return () => clearTimeout(h);
  }, [note]);

  const close = () => setOverlay(null);
  const broken = (s.status === "corrupt" || s.status === "unsupported") && !brokenSeen;

  return (
    <>
      {planner && <Planner key={`${planner.date}-${planner.itemId}-${planner.tab}`} date={planner.date} itemId={planner.itemId} tab={planner.tab} onClose={() => setPlanner(null)} />}
      {overlay?.kind === "quick" && <QuickSheet key={overlay.itemId} itemId={overlay.itemId} onClose={close} />}
      {overlay?.kind === "shift" && <ShiftHost itemId={overlay.itemId} onClose={close} />}
      {overlay?.kind === "add-spot" && <AddSpotSheet spotId={overlay.spotId} placeId={overlay.placeId} candidate={overlay.candidate} onClose={close} />}
      {overlay?.kind === "share" && <ShareSheet onClose={close} />}
      {overlay?.kind === "history" && <HistorySheet onClose={close} />}
      {overlay?.kind === "private" && <PrivateSheet onClose={close} />}
      {overlay?.kind === "import" && <ImportReview payload={overlay.payload} source={overlay.source} onClose={close} />}

      <Confirm
        open={broken}
        title={t.corruptTitle}
        body={s.status === "unsupported" ? t.unsupportedBody : t.corruptBody}
        ok={s.status === "unsupported" ? t.ok : t.corruptReset}
        cancel={s.status === "unsupported" ? t.close : t.corruptDownload}
        onOk={() => {
          if (s.status === "corrupt") discardBroken();
          setBrokenSeen(true);
        }}
        onCancel={() => {
          if (s.status === "corrupt") {
            const raw = readCorrupt(browserKV());
            if (raw) {
              const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
              const a = document.createElement("a");
              a.href = url;
              a.download = "hiroshima-trip-broken-data.json";
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 10_000);
            }
            return;
          }
          setBrokenSeen(true);
        }}
        testId="storage-broken"
      />

      <div
        ref={toastRef}
        popover="manual"
        role="status"
        aria-live="polite"
        className="toast-pop"
        data-testid="toast"
        data-open={note ? "true" : undefined}
      >
        {note && (
          <div
            key={note.id}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-[14px] font-medium shadow-xl ${note.tone === "error" ? "bg-vermilion text-white" : "bg-ink-1 text-white"}`}
          >
            <span className="min-w-0 flex-1 leading-snug" data-testid="toast-text">
              {note.text}
            </span>
            {note.undo && (
              <button
                type="button"
                className="press min-h-11 flex-none rounded-full px-3 text-[13.5px] font-semibold text-[#ffd9cf] underline underline-offset-2"
                onClick={() => {
                  const u = note.undo;
                  setNote(null);
                  u?.();
                }}
                data-testid="toast-undo"
              >
                {t.undo}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}
