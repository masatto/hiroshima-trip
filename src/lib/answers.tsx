"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { QUESTIONS } from "@/data/questions";
import { SPOTS } from "@/data/spots";
import type { Rating } from "@/data/types";
import { readStorage, STORAGE_KEYS, writeStorage } from "./storage";

/** 追加質問の回答。選択式は choices、自由記述・補足は text。 */
export type ExtraAnswer = { choices?: string[]; text?: string };

/** 保存・エクスポートされる回答データ */
export type Answers = {
  version: 1;
  /** 候補ID → 評価。未回答の候補はキー自体が存在しない */
  ratings: Record<string, Rating>;
  /** 質問ID → 回答 */
  extra: Record<string, ExtraAnswer>;
  updatedAt: string | null;
};

export const RATINGS: Rating[] = ["must", "want", "maybe", "no"];
export const RATING_EMOJI: Record<Rating, string> = { must: "❤️", want: "👍", maybe: "🤔", no: "➖" };

export const emptyAnswers = (): Answers => ({ version: 1, ratings: {}, extra: {}, updatedAt: null });

/** 外部から読み込んだデータを検証し、知らないIDや不正な値は捨てる。不正なら null。 */
export function parseAnswers(raw: unknown): Answers | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  // エクスポート形式 { app, answers: {...} } と素の Answers の両方を受け付ける
  const src = (obj.answers && typeof obj.answers === "object" ? obj.answers : obj) as Record<string, unknown>;
  if (typeof src.ratings !== "object" || src.ratings === null) return null;

  const spotIds = new Set(SPOTS.map((s) => s.id));
  const ratings: Record<string, Rating> = {};
  for (const [id, v] of Object.entries(src.ratings as Record<string, unknown>)) {
    if (spotIds.has(id) && RATINGS.includes(v as Rating)) ratings[id] = v as Rating;
  }

  const extra: Record<string, ExtraAnswer> = {};
  const rawExtra = (typeof src.extra === "object" && src.extra) || {};
  for (const q of QUESTIONS) {
    const a = (rawExtra as Record<string, unknown>)[q.id] as Record<string, unknown> | undefined;
    if (!a || typeof a !== "object") continue;
    const optionIds = new Set(q.options?.map((o) => o.id) ?? []);
    const choices = Array.isArray(a.choices)
      ? a.choices.filter((c): c is string => typeof c === "string" && optionIds.has(c))
      : [];
    const text = typeof a.text === "string" ? a.text.slice(0, 2000) : "";
    const entry: ExtraAnswer = {};
    if (choices.length) entry.choices = q.type === "single" ? choices.slice(0, 1) : choices;
    if (text) entry.text = text;
    if (entry.choices || entry.text) extra[q.id] = entry;
  }
  return {
    version: 1,
    ratings,
    extra,
    updatedAt: typeof src.updatedAt === "string" ? src.updatedAt : new Date().toISOString(),
  };
}

export const isExtraAnswered = (a?: ExtraAnswer) => !!a && (!!a.choices?.length || !!a.text?.trim());

type AnswersValue = {
  answers: Answers;
  /** localStorage からの読み込みが完了したか */
  loaded: boolean;
  setRating: (spotId: string, rating: Rating | null) => void;
  setExtra: (questionId: string, value: ExtraAnswer) => void;
  replaceAll: (a: Answers) => void;
  reset: () => void;
};

const AnswersContext = createContext<AnswersValue | null>(null);

export function AnswersProvider({ children }: { children: React.ReactNode }) {
  const [answers, setAnswers] = useState<Answers>(emptyAnswers);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const raw = readStorage(STORAGE_KEYS.answers);
    if (raw) {
      try {
        const parsed = parseAnswers(JSON.parse(raw));
        if (parsed) setAnswers(parsed);
      } catch {
        /* 壊れたデータは無視 */
      }
    }
    setLoaded(true);
  }, []);

  // 変更のたびに保存（読み込み完了前に空データで上書きしない）
  useEffect(() => {
    if (loaded) writeStorage(STORAGE_KEYS.answers, JSON.stringify(answers));
  }, [answers, loaded]);

  const touch = (a: Omit<Answers, "updatedAt">): Answers => ({ ...a, updatedAt: new Date().toISOString() });

  const setRating = useCallback((spotId: string, rating: Rating | null) => {
    setAnswers((prev) => {
      const ratings = { ...prev.ratings };
      if (rating) ratings[spotId] = rating;
      else delete ratings[spotId];
      return touch({ ...prev, ratings });
    });
  }, []);

  const setExtra = useCallback((questionId: string, value: ExtraAnswer) => {
    setAnswers((prev) => {
      const extra = { ...prev.extra };
      if (isExtraAnswered(value)) extra[questionId] = value;
      else delete extra[questionId];
      return touch({ ...prev, extra });
    });
  }, []);

  const replaceAll = useCallback((a: Answers) => setAnswers(a), []);
  const reset = useCallback(() => setAnswers(emptyAnswers()), []);

  const value = useMemo(
    () => ({ answers, loaded, setRating, setExtra, replaceAll, reset }),
    [answers, loaded, setRating, setExtra, replaceAll, reset],
  );
  return <AnswersContext.Provider value={value}>{children}</AnswersContext.Provider>;
}

export function useAnswers() {
  const ctx = useContext(AnswersContext);
  if (!ctx) throw new Error("useAnswers must be used inside AnswersProvider");
  return ctx;
}
