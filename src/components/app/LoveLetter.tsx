"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { LETTER } from "@/data/romance";
import { useApp } from "@/i18n/app";

/** ホームのカウントダウン横の「手紙」ショートカットから開くためのイベント名 */
export const OPEN_LETTER_EVENT = "hiroshima:open-letter";

const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * 隠しラブレター：封蝋（ハート）付きの封筒。
 * タップすると ①封蝋が消える → ②ふたが開く → ③便箋が封筒から上がる → ④便箋がそのまま広がって本文になる。
 * 便箋には最初からタイトルと罫線があり（白紙に見えない）、開いた本文は封筒のすぐ下につながって表示される。
 * 文章は data/romance.ts の LETTER。動きを減らす設定ではアニメーションなしで開く。
 */
export default function LoveLetter() {
  const { t } = useApp();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const dur = (s: number) => (reduce ? 0 : s);
  const sectionRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  // 開いたら本文の書き出しが見える位置まで（必要なときだけ）スクロールする
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(
      () => {
        const el = bodyRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        // 本文の上端が画面の下 40% より下にあるときだけ動かす（読んでいる位置を勝手に動かさない）
        if (r.top > window.innerHeight * 0.6 || r.top < 0) {
          window.scrollTo({ top: window.scrollY + r.top - window.innerHeight * 0.28, behavior: reduce ? "auto" : "smooth" });
        }
      },
      reduce ? 0 : 1050,
    );
    return () => window.clearTimeout(id);
  }, [open, reduce]);

  // カウントダウン横のショートカット：封筒までスクロールしてから開く
  useEffect(() => {
    const onOpen = () => {
      const el = sectionRef.current;
      if (!el) return;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      window.setTimeout(() => setOpen(true), reduce ? 0 : 450);
    };
    window.addEventListener(OPEN_LETTER_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_LETTER_EVENT, onOpen);
  }, [reduce]);

  return (
    <section ref={sectionRef} className="scroll-mt-20 pt-10" aria-labelledby="letter-hint" data-testid="love-letter" data-open={open}>
      <p id="letter-hint" className="text-center text-[13px] text-ink-2">
        {t.home.letterHint}
      </p>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="love-letter-body"
        aria-label={open ? t.home.letterClose : t.home.letterOpen}
        className="press relative mx-auto mt-4 block aspect-[1.6] w-[min(78vw,320px)] [perspective:900px]"
        data-testid="letter-envelope"
      >
        {/* 封筒の裏 */}
        <span className="absolute inset-0 rounded-[10px] bg-envelope shadow-[0_18px_36px_-18px_rgba(59,43,48,.55)]" />
        {/* 便箋（ふたが開いたあと、封筒から上がる。タイトルと罫線入りで白紙に見えないように） */}
        <motion.span
          className="letter-paper absolute inset-x-[7%] top-[8%] bottom-[6%] overflow-hidden rounded-[6px] shadow-[0_2px_6px_rgba(0,0,0,.08)]"
          initial={false}
          animate={{ y: open ? "-38%" : "0%" }}
          transition={{ duration: dur(0.5), delay: open ? dur(0.45) : 0, ease: EASE }}
          aria-hidden
        >
          <span className="f-script absolute inset-x-0 top-[9%] text-center text-[19px] text-rose-text">{LETTER.title}</span>
          <span className="letter-lines absolute inset-x-[12%] top-[34%] bottom-[14%]" />
        </motion.span>
        {/* 封筒の前（ポケット） */}
        <span
          className="absolute inset-0 rounded-[10px] bg-[linear-gradient(180deg,#e6c7c8,#dcb6b8)] [clip-path:polygon(0_32%,50%_66%,100%_32%,100%_100%,0_100%)]"
          aria-hidden
        />
        {/* ふた（封蝋が消えてから開く） */}
        <motion.span
          className="absolute inset-x-0 top-0 h-[62%] origin-top rounded-t-[10px] bg-[linear-gradient(180deg,#d4a7aa,#c9989c)] [clip-path:polygon(0_0,100%_0,50%_100%)]"
          style={{ zIndex: open ? 0 : 3 }}
          initial={false}
          animate={{ rotateX: open ? 180 : 0 }}
          transition={{ duration: dur(0.45), delay: open ? dur(0.18) : 0, ease: [0.4, 0, 0.2, 1] }}
          aria-hidden
        />
        {/* 封蝋（ハート）：最初に外れる */}
        <motion.span
          className="absolute left-1/2 top-[62%] z-[4] flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#b8707c,#8e4a57)] shadow-[0_3px_8px_rgba(80,30,40,.4)]"
          initial={false}
          animate={{ opacity: open ? 0 : 1, scale: open ? 0.6 : 1, y: open ? 6 : 0 }}
          transition={{ duration: dur(0.2) }}
          aria-hidden
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="#f6dde1">
            <path d="M12 20.5s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.4-7.5 10-7.5 10z" />
          </svg>
        </motion.span>
        {/* 開けたときだけ、小さなハートが一度だけふわっと上がる */}
        {open && !reduce && (
          <span className="pointer-events-none absolute left-1/2 top-[30%] z-[5]" aria-hidden>
            {[-46, -20, 6, 30, 52].map((x, i) => (
              <span
                key={x}
                className="float-heart absolute text-rose"
                style={{ left: x, animationDelay: `${0.6 + i * 0.09}s`, fontSize: 11 + (i % 3) * 3 }}
              >
                ♥
              </span>
            ))}
          </span>
        )}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          // 便箋が上から下へ広がるように表示（上がった便箋と同じ紙・同じ幅感で、封筒のすぐ下につなげる）
          <motion.div
            key="letter"
            ref={bodyRef}
            className="relative z-[1] mx-auto -mt-2 w-full max-w-[400px] origin-top"
            initial={reduce ? false : { opacity: 0, clipPath: "inset(0 0 88% 0 round 6px)", y: -18 }}
            animate={{ opacity: 1, clipPath: "inset(0 0 0% 0 round 6px)", y: 0 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, transition: { duration: 0.2 } }}
            transition={{ duration: 0.7, delay: reduce ? 0 : 0.85, ease: EASE }}
          >
            <LetterBody onClose={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/** 手紙の本文（ホームの封筒と、旅行中の「手紙を読み返す」で共通） */
export function LetterBody({ onClose }: { onClose?: () => void }) {
  const { t, lang } = useApp();
  const body = LETTER.body[lang];
  return (
    <article
      id="love-letter-body"
      className="letter-paper relative rounded-[6px] px-6 pb-7 pt-6 shadow-[0_20px_44px_-24px_rgba(59,43,48,.45)]"
      data-testid="letter-body"
      lang={lang}
    >
      <h3 className="f-script text-[30px] leading-tight text-rose-text">{LETTER.title}</h3>
      <div className="mt-3 space-y-3 text-[15px] leading-[1.95] text-ink-1">
        {body.map((p, i) =>
          i === body.length - 1 ? (
            <p key={i} className="pt-2 text-right text-[18px] text-rose-text">
              <span className="f-hand">{p}</span>
            </p>
          ) : (
            <p key={i}>{p}</p>
          ),
        )}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="press mx-auto mt-6 flex min-h-11 items-center rounded-full border border-hair bg-white/70 px-5 text-[13px] font-semibold text-ink-2"
          data-testid="letter-close"
        >
          {t.home.letterClose}
        </button>
      )}
    </article>
  );
}

/** 旅行中（ホームが LIVE になる期間）に手紙を読み返すための入口。日程ページの最後に置く */
export function LetterRevisit() {
  const { t } = useApp();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  return (
    <section className="mt-6 px-4 sm:px-0" data-testid="letter-revisit">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="love-letter-body"
        className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-[18px] border border-hair bg-surface text-[13.5px] font-semibold text-rose-text"
        data-testid="letter-revisit-toggle"
      >
        <span aria-hidden>♡</span>
        {open ? t.home.letterClose : t.home.letterReread}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="revisit"
            className="mx-auto mt-3 max-w-[400px]"
            initial={reduce ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.15 } }}
            transition={{ duration: reduce ? 0 : 0.35, ease: EASE }}
          >
            <LetterBody onClose={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
