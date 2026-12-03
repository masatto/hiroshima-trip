"use client";

import type { Lang } from "@/data/types";
import { useStory } from "@/i18n/story";

/**
 * 右上の言語切り替え（KO / JA）。
 * 切り替えても同じ位置に留まるよう、画面内で一番上に見えている見出しを基準にスクロール位置を補正する。
 */
export default function LangToggle({ dark }: { dark: boolean }) {
  const { s, lang, setLang } = useStory();

  const change = (next: Lang) => {
    if (next === lang) return;
    const anchor = findAnchor();
    const before = anchor?.getBoundingClientRect().top ?? 0;
    setLang(next);
    if (!anchor) return;
    // 文言の長さが変わっても、基準要素が同じ位置に見えるように
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const after = anchor.getBoundingClientRect().top;
        const diff = after - before;
        if (Math.abs(diff) > 1) window.scrollBy({ top: diff, behavior: "instant" as ScrollBehavior });
      }),
    );
  };

  return (
    <div
      role="group"
      aria-label={s.langLabel}
      className={`fixed right-[max(0.75rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))] z-40 flex rounded-full p-1 text-[12px] font-semibold transition-colors duration-500 ${
        dark ? "glass text-white" : "glass-light text-night"
      }`}
      data-testid="lang-toggle"
    >
      {(
        [
          ["ko", "KO", "한국어"],
          ["ja", "JA", "日本語"],
        ] as const
      ).map(([code, short, full]) => (
        <button
          key={code}
          type="button"
          onClick={() => change(code)}
          aria-pressed={lang === code}
          aria-label={full}
          lang={code}
          className={`font-latin min-h-9 min-w-11 rounded-full px-3 tracking-[0.14em] transition-colors ${
            lang === code ? (dark ? "bg-white text-night" : "bg-night text-paper") : "opacity-70"
          }`}
        >
          {short}
        </button>
      ))}
    </div>
  );
}

function findAnchor(): HTMLElement | null {
  const els = document.querySelectorAll<HTMLElement>("[data-anchor]");
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.bottom > 0 && r.top < window.innerHeight) return el;
  }
  return null;
}
