"use client";

import { motion, useDragControls, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { useApp } from "@/i18n/app";
import { IconClose } from "./Icons";
import { ownCancel } from "@/components/planner/ui";

/**
 * ボトムシートの枠（ネイティブ <dialog>：フォーカス管理・Esc・背面の不活性化はブラウザ任せ）。
 * 上部のつまみを下へドラッグしても閉じられる。
 */
export default function BottomSheet({
  open,
  onClose,
  labelledBy,
  testId,
  overPhoto = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  testId: string;
  /** 一番上が写真（つまみ・閉じるボタンを白系に） */
  overPhoto?: boolean;
  children: React.ReactNode;
}) {
  const { t } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useDragControls();
  const reduce = useReducedMotion();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      d.querySelector<HTMLElement>("[data-scroll]")?.scrollTo({ top: 0 });
    } else if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={labelledBy}
      onClose={(e) => {
        // 入れ子のダイアログ（シートの中の確認など）が閉じたときは、このシートは閉じない（React の合成イベントは親へ伝わる）
        if (ownCancel(e)) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      data-testid={testId}
    >
      {open && (
        <motion.div
          drag={reduce ? false : "y"}
          dragControls={drag}
          dragListener={false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.6 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 110 || info.velocity.y > 600) onClose();
          }}
          className="flex max-h-[90svh] flex-col"
        >
          <div
            className="absolute inset-x-0 top-0 z-10 flex h-7 cursor-grab touch-none justify-center pt-2"
            onPointerDown={(e) => drag.start(e)}
            aria-hidden
          >
            <span className={`h-1 w-10 rounded-full ${overPhoto ? "bg-white/80" : "bg-ink-1/20"}`} />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.sheet.close}
            className={`press hit absolute right-3 top-3 z-10 flex h-9 w-9 [--hit:-4px] items-center justify-center rounded-full ${
              overPhoto ? "bg-black/35 text-white backdrop-blur" : "bg-ink-1/[0.06] text-ink-1"
            }`}
          >
            <IconClose className="h-4 w-4" />
          </button>
          <div data-scroll className="overflow-y-auto overscroll-contain pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            {children}
          </div>
        </motion.div>
      )}
    </dialog>
  );
}
