"use client";

import { useRef, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { PT } from "@/i18n/planner";
import { encodePayload, HASH_PREFIX, LINK_SOFT_LIMIT, makePayload, MAX_JSON } from "@/lib/plan/share";
import { useTrip } from "@/lib/plan/store";
import { openEditor, toast } from "./bus";
import { downloadPlan, readFileText } from "./file";
import { Btn, FullScreen } from "./ui";

/**
 * 共有（S-09）。保存済みの計画を共有リンク（#import=…）または JSON ファイルにする。
 * 変更履歴・言語・手紙・現在地は含めない。ホテル・新幹線の詳細は明示したときだけ（警告つき）。
 * 共有データは暗号化しない（画面で明示する）。
 */
export default function ShareSheet({ onClose }: { onClose: () => void }) {
  const { lang } = useI18n();
  const t = PT[lang];
  const { plan, priv } = useTrip();
  const [withPrivate, setWithPrivate] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const make = async () => {
    setBusy(true);
    try {
      const enc = await encodePayload(makePayload(plan, withPrivate ? priv : null));
      setLink(`${location.origin}${location.pathname}${HASH_PREFIX}${enc}`);
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast({ text: t.copied });
    } catch {
      // クリップボードが使えないときは選択状態にして手動でコピーしてもらう
      const el = document.getElementById("share-link") as HTMLTextAreaElement | null;
      el?.select();
    }
  };
  const share = async () => {
    if (!link) return;
    try {
      await navigator.share({ url: link, title: t.shareTitle });
    } catch {
      /* 取り消し・未対応はそのまま */
    }
  };
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <FullScreen open onClose={onClose} title={t.shareTitle} testId="share-sheet">
      <div className="space-y-4 px-4 pb-10 pt-4">
        <p className="text-[14px] leading-relaxed text-ink-2">{t.shareLead}</p>
        <div className="rounded-2xl border border-hair bg-surface p-3.5 text-[13px] leading-relaxed text-ink-2">
          <p className="font-semibold text-vermilion" data-testid="share-unencrypted">
            {t.shareNote}
          </p>
          <p className="mt-2">{t.shareIncludes}</p>
          <p className="mt-1">{t.shareExcludes}</p>
          <p className="mt-1">{t.noteHint}</p>
        </div>

        <label className={`flex min-h-11 items-start gap-3 rounded-2xl border border-hair p-3 ${priv ? "" : "opacity-50"}`}>
          <input
            type="checkbox"
            className="mt-0.5 h-5 w-5 flex-none accent-[var(--color-vermilion)]"
            checked={withPrivate}
            disabled={!priv}
            onChange={(e) => {
              setWithPrivate(e.target.checked);
              setLink(null);
            }}
            data-testid="share-private"
          />
          <span>
            <span className="block text-[14px] font-semibold">{t.includePrivate}</span>
            {withPrivate && (
              <span className="mt-1 block text-[13px] leading-relaxed text-vermilion" role="alert" data-testid="share-private-warn">
                {t.includePrivateWarn}
              </span>
            )}
          </span>
        </label>

        {!link ? (
          <Btn primary className="w-full" disabled={busy} onClick={make} testId="share-make">
            {t.makeLink}
          </Btn>
        ) : (
          <div className="space-y-2.5">
            <textarea id="share-link" readOnly value={link} className="block h-24 w-full resize-none rounded-xl border border-hair bg-surface p-2.5 font-mono text-[11.5px] leading-snug text-ink-2" data-testid="share-link" />
            <p className={`text-[12.5px] ${link.length > LINK_SOFT_LIMIT ? "text-vermilion" : "text-ink-3"}`} data-testid="share-length">
              {link.length > LINK_SOFT_LIMIT ? t.linkLong(link.length) : t.linkLen(link.length)}
            </p>
            <div className={`grid gap-2 ${canShare ? "grid-cols-2" : ""}`}>
              <Btn primary onClick={copy} testId="share-copy">
                {t.copy}
              </Btn>
              {canShare && (
                <Btn onClick={share} testId="share-native">
                  {t.shareVia}
                </Btn>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 border-t border-hair pt-4">
          <Btn onClick={() => downloadPlan(plan, withPrivate ? priv : null)} testId="share-download">
            {t.download}
          </Btn>
          <Btn onClick={() => fileRef.current?.click()} testId="share-import-file">
            {t.importFile}
          </Btn>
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
              if (text === null) {
                toast({ text: t.importError.size, tone: "error" });
                return;
              }
              onClose();
              openEditor({ kind: "import", payload: text, source: "file" });
            }}
            data-testid="import-file-input"
          />
        </div>
      </div>
    </FullScreen>
  );
}
