"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { L10n, Lang } from "@/data/types";
import { readStorage, STORAGE_KEYS, writeStorage } from "@/lib/storage";
import ja from "./ja";
import ko from "./ko";

const DICTS = { ja, ko };
export const DEFAULT_LANG: Lang = "ko";

type I18nValue = {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** UI文言辞書 */
  t: typeof ja;
  /** データ内の対訳テキストを現在の言語で取り出す */
  tx: (v: L10n) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);

  useEffect(() => {
    const saved = readStorage(STORAGE_KEYS.lang);
    if (saved === "ja" || saved === "ko") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = DICTS[lang].siteTitle;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    writeStorage(STORAGE_KEYS.lang, l);
  }, []);

  const tx = useCallback((v: L10n) => v[lang], [lang]);

  return (
    <I18nContext.Provider value={{ lang, setLang, t: DICTS[lang], tx }}>{children}</I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
