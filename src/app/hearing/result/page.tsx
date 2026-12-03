"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useRatingLabel } from "@/components/RatingButtons";
import { QUESTIONS } from "@/data/questions";
import { SPOTS } from "@/data/spots";
import type { Rating, Spot } from "@/data/types";
import { useI18n } from "@/i18n/I18nProvider";
import { isExtraAnswered, parseAnswers, RATING_EMOJI, useAnswers } from "@/lib/answers";
import { assetPath } from "@/lib/assetPath";
import { copyText } from "@/lib/clipboard";
import { buildExportJson, buildPlanText } from "@/lib/exportText";

const btn = "flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 text-[15px] font-bold";

function SpotList({ spots, emptyLabel }: { spots: Spot[]; emptyLabel: string }) {
  const { tx } = useI18n();
  if (!spots.length) return <p className="text-[14px] text-muted">{emptyLabel}</p>;
  return (
    <ul className="space-y-2">
      {spots.map((s) => (
        <li key={s.id} className="flex items-center gap-3">
          {s.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={assetPath(s.image.src)} alt="" className="size-11 shrink-0 rounded-xl bg-cream object-cover"
              loading="lazy"
              onError={(e) => (e.currentTarget.style.visibility = "hidden")}
            />
          ) : (
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-cream text-xl">{s.emoji}</span>
          )}
          <span className="text-[15px] font-medium">{tx(s.name)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function ResultPage() {
  const { t, tx } = useI18n();
  const { answers, replaceAll, reset } = useAnswers();
  const ratingLabel = useRatingLabel();
  const [toast, setToast] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paste, setPaste] = useState("");
  const [importError, setImportError] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLTextAreaElement>(null);

  const planText = useMemo(() => buildPlanText(answers), [answers]);
  const sights = SPOTS.filter((s) => s.group !== "food");
  const foods = SPOTS.filter((s) => s.group === "food");
  const pick = (list: Spot[], r: Rating) => list.filter((s) => answers.ratings[s.id] === r);
  const unanswered = SPOTS.filter((s) => !answers.ratings[s.id]);
  const unansweredQ = QUESTIONS.filter((q) => !isExtraAnswered(answers.extra[q.id]));

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const onCopy = async () => {
    const ok = await copyText(planText);
    setCopyFailed(!ok);
    if (ok) showToast(t.result.copied);
    else previewRef.current?.closest("details")?.setAttribute("open", "");
  };

  const onCopyJson = async () => {
    const ok = await copyText(buildExportJson(answers));
    showToast(ok ? t.result.copied : t.result.copyFailed);
  };

  const onDownload = () => {
    const blob = new Blob([buildExportJson(answers)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hiroshima-trip-answers-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importFromText = (text: string) => {
    try {
      const parsed = parseAnswers(JSON.parse(text));
      if (!parsed) throw new Error("invalid");
      replaceAll(parsed);
      setImportError(false);
      setPaste("");
      showToast(t.result.importOk);
    } catch {
      setImportError(true);
    }
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) importFromText(await f.text());
    e.target.value = "";
  };

  const section = (title: string, list: Spot[], testId: string) => (
    <section className="rounded-[28px] border border-beige bg-white p-5" data-testid={testId}>
      <h2 className="mb-3 text-[16px] font-bold">
        {title} <span className="text-[13px] font-normal text-muted">({list.length})</span>
      </h2>
      <SpotList spots={list} emptyLabel={t.result.none} />
    </section>
  );

  const foodWanted = foods.filter((s) => ["must", "want", "maybe"].includes(answers.ratings[s.id] ?? ""));

  return (
    <div className="space-y-5 px-4 pt-6">
      <div>
        <h1 className="font-display text-[26px] text-wine">{t.result.title}</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">{t.result.lead}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 text-center">
        <Link href="/hearing/" className="rounded-2xl bg-cream px-3 py-3" data-testid="unanswered-count">
          <span className="block text-[24px] font-bold text-wine">{unanswered.length}</span>
          <span className="text-[12px] text-muted">{t.result.unansweredSpots}</span>
        </Link>
        <Link href="/hearing/questions/" className="rounded-2xl bg-cream px-3 py-3">
          <span className="block text-[24px] font-bold text-wine">{unansweredQ.length}</span>
          <span className="text-[12px] text-muted">{t.result.unansweredQuestions}</span>
        </Link>
      </div>

      {section(t.result.must, pick(sights, "must"), "result-must")}
      {section(t.result.want, pick(sights, "want"), "result-want")}
      {section(t.result.maybe, pick(sights, "maybe"), "result-maybe")}

      <section className="rounded-[28px] border border-beige bg-white p-5" data-testid="result-food">
        <h2 className="mb-3 text-[16px] font-bold">
          {t.result.food} <span className="text-[13px] font-normal text-muted">({foodWanted.length})</span>
        </h2>
        {foodWanted.length === 0 ? (
          <p className="text-[14px] text-muted">{t.result.none}</p>
        ) : (
          <ul className="space-y-2">
            {(["must", "want", "maybe"] as Rating[]).flatMap((r) =>
              pick(foods, r).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 text-[15px]">
                  <span className="font-medium">
                    {s.emoji} {tx(s.name)}
                  </span>
                  <span className="shrink-0 text-[12px] text-muted">
                    {RATING_EMOJI[r]} {ratingLabel(r, true)}
                  </span>
                </li>
              )),
            )}
          </ul>
        )}
      </section>

      <section className="rounded-[28px] border border-beige bg-white p-5" data-testid="result-extra">
        <h2 className="mb-3 text-[16px] font-bold">{t.result.extra}</h2>
        <dl className="space-y-3">
          {QUESTIONS.map((q) => {
            const a = answers.extra[q.id];
            const labels = (a?.choices ?? []).map((c) => q.options?.find((o) => o.id === c)).filter(Boolean);
            return (
              <div key={q.id} className="border-b border-beige pb-3 last:border-0 last:pb-0">
                <dt className="text-[12px] text-muted">{tx(q.title)}</dt>
                <dd className="mt-1 text-[14px] leading-relaxed">
                  {isExtraAnswered(a) ? (
                    <>
                      {labels.length > 0 && <span>{labels.map((o) => tx(o!.label)).join(" · ")}</span>}
                      {a?.text?.trim() && <span className="block whitespace-pre-wrap text-ink/80">“{a.text.trim()}”</span>}
                    </>
                  ) : (
                    <span className="text-muted">{t.result.noAnswer}</span>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      </section>

      {pick(SPOTS, "no").length > 0 && (
        <details className="rounded-[28px] border border-beige bg-white p-5">
          <summary className="cursor-pointer text-[15px] font-bold">
            {t.result.no} ({pick(SPOTS, "no").length})
          </summary>
          <p className="mt-3 text-[14px] leading-relaxed text-muted">
            {pick(SPOTS, "no").map((s) => tx(s.name)).join(t.result.listSeparator)}
          </p>
        </details>
      )}

      <section className="space-y-3 rounded-[28px] bg-cream p-5">
        <h2 className="text-[16px] font-bold">{t.result.actions}</h2>
        <button type="button" onClick={onCopy} className={`${btn} bg-wine text-white`} data-testid="copy-text">
          📋 {t.result.copy}
        </button>
        {copyFailed && <p className="text-[13px] text-wine">{t.result.copyFailed}</p>}
        <details className="rounded-2xl bg-white p-3">
          <summary className="cursor-pointer text-[13px] text-muted">{t.result.copyPreview}</summary>
          <textarea
            ref={previewRef}
            readOnly
            value={planText}
            rows={12}
            data-testid="plan-text"
            onFocus={(e) => e.currentTarget.select()}
            className="mt-2 w-full rounded-xl border border-beige bg-ivory p-3 font-mono text-[12px] leading-relaxed"
          />
        </details>

        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onDownload} className={`${btn} border border-sand bg-white text-[14px]`} data-testid="export-json">
            ⬇️ {t.result.exportJson}
          </button>
          <button type="button" onClick={onCopyJson} className={`${btn} border border-sand bg-white text-[14px]`}>
            📄 {t.result.copyJson}
          </button>
        </div>

        <details className="rounded-2xl bg-white p-4" data-testid="import-section">
          <summary className="cursor-pointer text-[14px] font-bold">⬆️ {t.result.importJson}</summary>
          <div className="mt-3 space-y-3">
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={onFile}
              className="hidden"
              data-testid="import-file"
            />
            <button type="button" onClick={() => fileRef.current?.click()} className={`${btn} border border-sand bg-ivory text-[14px]`}>
              📂 {t.result.importFile}
            </button>
            <label className="block text-[13px] text-muted">
              {t.result.importPaste}
              <textarea
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                rows={4}
                data-testid="import-paste"
                className="mt-1 w-full rounded-xl border border-sand bg-ivory p-3 font-mono text-[13px]"
              />
            </label>
            <button
              type="button"
              disabled={!paste.trim()}
              onClick={() => importFromText(paste)}
              className={`${btn} bg-ink text-[14px] text-white disabled:opacity-40`}
              data-testid="import-paste-button"
            >
              {t.result.importButton}
            </button>
            {importError && (
              <p className="text-[13px] text-wine" role="alert">
                {t.result.importError}
              </p>
            )}
          </div>
        </details>

        <div className="grid grid-cols-2 gap-2 pt-2">
          <Link href="/hearing/" className={`${btn} border border-sand bg-white text-[14px]`}>
            ✏️ {t.result.edit}
          </Link>
          <Link href="/hearing/questions/" className={`${btn} border border-sand bg-white text-[14px]`}>
            💬 {t.result.editQuestions}
          </Link>
        </div>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className={`${btn} text-[14px] text-wine underline underline-offset-4`}
          data-testid="reset"
        >
          {t.result.reset}
        </button>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title={t.result.resetTitle}
        body={t.result.resetBody}
        confirmLabel={t.result.resetConfirm}
        cancelLabel={t.result.cancel}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          reset();
          setConfirmOpen(false);
          showToast(t.result.resetDone);
        }}
      />

      <div
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 transition-opacity ${
          toast ? "opacity-100" : "opacity-0"
        }`}
      >
        {toast && (
          <span data-testid="toast" className="rounded-full bg-ink px-5 py-2.5 text-[14px] text-white shadow-lg">
            {toast}
          </span>
        )}
      </div>
    </div>
  );
}
