"use client";

import { useEffect, useRef } from "react";
import { IconClose } from "@/components/app/Icons";

/**
 * 予定編集の部品。通常画面と同じ配色・文字で、編集用に実用的な見た目にする。
 * 全画面・確認はネイティブ <dialog>（フォーカス管理・Esc・背面の不活性化をブラウザに任せる）。
 */

/**
 * ダイアログの cancel（Esc）がそのダイアログ自身のものか。
 * React の合成イベントは、入れ子にしたダイアログ（予定管理の中のメニューなど）の cancel を親のダイアログにも伝えるため、
 * 親が自分の cancel と取り違えて一緒に閉じないようにする。
 */
export const ownCancel = (e: React.SyntheticEvent) => e.target === e.currentTarget;

/** 全画面の編集画面。Esc・× は onClose（未保存の確認は呼び出し側） */
export function FullScreen({
  open,
  onClose,
  title,
  testId,
  right,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  testId: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [open]);
  const id = `${testId}-title`;
  return (
    <dialog
      ref={ref}
      className="fullscreen"
      aria-labelledby={id}
      onCancel={(e) => {
        if (!ownCancel(e)) return;
        e.preventDefault();
        onClose();
      }}
      data-testid={testId}
    >
      {open && (
        <div className="flex h-full flex-col">
          <header className="flex flex-none items-center gap-2 border-b border-hair bg-canvas/95 px-2 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] backdrop-blur">
            <button
              type="button"
              onClick={onClose}
              className="press flex h-11 w-11 flex-none items-center justify-center rounded-full text-ink-1"
              aria-label="close"
              data-testid={`${testId}-close`}
            >
              <IconClose className="h-5 w-5" />
            </button>
            <h2 id={id} className="min-w-0 flex-1 truncate text-[16.5px] font-semibold">
              {title}
            </h2>
            {right}
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" data-scroll>
            {children}
          </div>
          {footer && (
            <div className="flex-none border-t border-hair bg-canvas/95 px-3 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-2.5 backdrop-blur">{footer}</div>
          )}
        </div>
      )}
    </dialog>
  );
}

/** 確認ダイアログ */
export function Confirm({
  open,
  title,
  body,
  ok,
  cancel,
  onOk,
  onCancel,
  danger,
  testId = "confirm",
  children,
}: {
  open: boolean;
  title: string;
  body?: string;
  ok: string;
  cancel: string;
  onOk: () => void;
  onCancel: () => void;
  danger?: boolean;
  testId?: string;
  children?: React.ReactNode;
}) {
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
        if (!ownCancel(e)) return;
        e.preventDefault();
        onCancel();
      }}
      aria-labelledby={`${testId}-title`}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-[24px] bg-canvas p-5 text-ink-1 shadow-2xl backdrop:bg-black/40"
      data-testid={testId}
    >
      {open && (
        <>
          <h2 id={`${testId}-title`} className="text-[17px] font-semibold leading-snug">
            {title}
          </h2>
          {body && <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{body}</p>}
          {children}
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button type="button" onClick={onCancel} className="press min-h-12 rounded-2xl border border-hair bg-surface text-[14px] font-medium" data-testid={`${testId}-cancel`}>
              {cancel}
            </button>
            <button
              type="button"
              onClick={onOk}
              className={`press min-h-12 rounded-2xl text-[14px] font-semibold text-white ${danger ? "bg-vermilion" : "bg-ink-1"}`}
              data-testid={`${testId}-ok`}
            >
              {ok}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

export function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-[12.5px] font-semibold text-ink-2">
      {children}
    </label>
  );
}

export const inputCls =
  "mt-1 block min-h-11 w-full rounded-xl border border-hair bg-surface px-3 text-[16px] text-ink-1 outline-none focus:border-ink-1/40 disabled:bg-ink-1/[0.04] disabled:text-ink-3";

/** 選択肢のボタン列（日付・確定区分など） */
export function Choice<T extends string>({
  value,
  options,
  onChange,
  disabled,
  testId,
  label,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  disabled?: boolean;
  testId?: string;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="mt-1 flex flex-wrap gap-1.5" data-testid={testId}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          disabled={disabled}
          onClick={() => onChange(o.id)}
          className={`press min-h-11 rounded-full px-3.5 text-[13.5px] font-medium disabled:opacity-50 ${
            value === o.id ? "bg-ink-1 text-white" : "border border-hair bg-surface text-ink-1"
          }`}
          data-value={o.id}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  primary,
  danger,
  testId,
  disabled,
  className = "",
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
  danger?: boolean;
  testId?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`press flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-[14px] font-semibold disabled:opacity-40 ${
        primary ? "bg-ink-1 text-white" : danger ? "border border-vermilion/40 bg-surface text-vermilion" : "border border-hair bg-surface text-ink-1"
      } ${className}`}
      data-testid={testId}
    >
      {children}
    </button>
  );
}

/** 錠前のアイコン */
export function IconLock({ className = "h-3.5 w-3.5", open = false }: { className?: string; open?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <rect x="3" y="7" width="10" height="7" rx="1.6" />
      <path d={open ? "M5.5 7V5a2.5 2.5 0 0 1 4.8-1" : "M5.5 7V5a2.5 2.5 0 0 1 5 0v2"} strokeLinecap="round" />
    </svg>
  );
}

export function IconPencil({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
      <path d="M10.5 2.8 13.2 5.5 5.8 12.9 2.6 13.4 3.1 10.2z" />
      <path d="M9.3 4 12 6.7" />
    </svg>
  );
}

export function IconDots({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden>
      <circle cx="3.5" cy="8" r="1.4" />
      <circle cx="8" cy="8" r="1.4" />
      <circle cx="12.5" cy="8" r="1.4" />
    </svg>
  );
}

export function IconChevron({ className = "h-4 w-4", dir = "up" }: { className?: string; dir?: "up" | "down" }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={dir === "up" ? "M4 10l4-4 4 4" : "M4 6l4 4 4-4"} />
    </svg>
  );
}
