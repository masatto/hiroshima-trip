"use client";

import Link from "next/link";
import QuestionCard from "@/components/QuestionCard";
import { QUESTIONS } from "@/data/questions";
import { useI18n } from "@/i18n/I18nProvider";

export default function QuestionsPage() {
  const { t } = useI18n();
  return (
    <div className="space-y-6 px-4 pt-6">
      <div>
        <h1 className="font-display text-[26px] text-wine">{t.questions.title}</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">{t.questions.lead}</p>
      </div>
      {QUESTIONS.map((q, i) => (
        <QuestionCard key={q.id} q={q} index={i} />
      ))}
      <Link href="/hearing/result/" className="block rounded-2xl bg-wine px-5 py-4 text-center text-[15px] font-bold text-white">
        {t.questions.toResult} →
      </Link>
    </div>
  );
}
