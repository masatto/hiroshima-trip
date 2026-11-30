"use client";

import { useEffect, useRef } from "react";

type Props = {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** 確認ダイアログ（ネイティブ <dialog> を使用） */
export default function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      aria-labelledby="confirm-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-[28px] bg-ivory p-6 text-ink shadow-2xl backdrop:bg-black/40"
    >
      <h2 id="confirm-title" className="text-[17px] font-bold">
        {title}
      </h2>
      <p className="mt-2 text-[14px] leading-relaxed text-muted">{body}</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" onClick={onCancel} className="min-h-12 rounded-2xl border border-sand bg-white font-medium">
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          data-testid="confirm-reset"
          className="min-h-12 rounded-2xl bg-wine font-bold text-white"
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
