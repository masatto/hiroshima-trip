"use client";

import { useMotionValue, type MotionValue } from "motion/react";
import { type RefObject, useEffect } from "react";

/**
 * 要素のスクロール進捗（0〜1）を MotionValue で返す。
 * - "pin":     要素の上端が画面上端に来てから、下端が画面下端に来るまで（sticky 演出用）
 * - "through": 要素が画面下から入ってから、画面上へ抜けるまで（パララックス用）
 * Motion の useScroll はブラウザのネイティブ ScrollTimeline に委ねる場合があり、
 * sticky 内の要素で進捗がずれることがあったため、スクロール位置から自前で計算する。
 */
export function useSectionProgress(ref: RefObject<HTMLElement | null>, mode: "pin" | "through"): MotionValue<number> {
  const progress = useMotionValue(0);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const v = mode === "pin" ? -r.top / Math.max(1, r.height - vh) : (vh - r.top) / (vh + r.height);
      progress.set(Math.min(1, Math.max(0, v)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, mode, progress]);
  return progress;
}
