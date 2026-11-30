"use client";

import type { Question } from "@/data/types";
import { useI18n } from "@/i18n/I18nProvider";
import { isExtraAnswered, useAnswers } from "@/lib/answers";

export default function QuestionCard({ q, index }: { q: Question; index: number }) {
  const { t, tx } = useI18n();
  const { answers, setExtra } = useAnswers();
  const value = answers.extra[q.id] ?? {};
  const choices = value.choices ?? [];
  const answered = isExtraAnswered(value);

  const toggle = (id: string) => {
    let next: string[];
    if (q.type === "single") next = choices[0] === id ? [] : [id];
    else if (choices.includes(id)) next = choices.filter((c) => c !== id);
    else if (q.id === "cantEat" && id === "none") next = ["none"]; // 「特になし」は他と排他
    else next = [...choices.filter((c) => !(q.id === "cantEat" && c === "none")), id];
    setExtra(q.id, { ...value, choices: next });
  };

  const textArea = (placeholder: string, rows: number) => (
    <textarea
      data-testid={`q-text-${q.id}`}
      value={value.text ?? ""}
      onChange={(e) => setExtra(q.id, { ...value, text: e.target.value })}
      placeholder={placeholder}
      rows={rows}
      className="mt-3 w-full resize-y rounded-2xl border border-sand bg-ivory px-4 py-3 leading-relaxed outline-none focus:border-wine"
    />
  );

  return (
    <section
      data-testid="question-card"
      data-question-id={q.id}
      className={`rounded-[28px] border bg-white p-5 shadow-[0_6px_24px_-14px_rgba(59,47,42,0.25)] ${
        answered ? "border-wine/40" : "border-beige"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[16px] font-bold leading-snug">
          <span className="font-display mr-2 text-wine">Q{index + 1}.</span>
          {tx(q.title)}
        </h2>
        {answered && (
          <span className="shrink-0 rounded-full bg-wine-soft px-2.5 py-1 text-[11px] font-bold text-wine">
            ✓ {t.questions.answered}
          </span>
        )}
      </div>
      {q.hint && <p className="mt-1 text-[13px] text-muted">{tx(q.hint)}</p>}

      {q.options && (
        <div className="mt-4 flex flex-wrap gap-2" role={q.type === "single" ? "radiogroup" : "group"}>
          {q.options.map((o) => {
            const on = choices.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                data-option={o.id}
                role={q.type === "single" ? "radio" : undefined}
                aria-checked={q.type === "single" ? on : undefined}
                aria-pressed={q.type === "multi" ? on : undefined}
                onClick={() => toggle(o.id)}
                className={`min-h-11 rounded-2xl border px-4 py-2 text-left text-[14px] leading-snug transition-colors ${
                  on ? "border-wine bg-wine text-white" : "border-sand bg-ivory text-ink"
                }`}
              >
                {q.type === "multi" && <span aria-hidden>{on ? "☑︎ " : "☐ "}</span>}
                {tx(o.label)}
              </button>
            );
          })}
        </div>
      )}

      {q.type === "text" && textArea(t.questions.textPlaceholder, 3)}
      {q.type !== "text" && q.withNote && textArea(t.questions.notePlaceholder, 2)}
    </section>
  );
}
