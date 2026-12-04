"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { LETTER } from "@/data/romance";
import { useApp } from "@/i18n/app";

/**
 * 隠しラブレター：封蝋（ハート）付きの封筒。タップするとふたが開いて便箋が少し出て、下に手紙が表示される。
 * 文章は data/romance.ts の LETTER。動きを減らす設定ではアニメーションなしで開く。
 */
export default function LoveLetter() {
  const { t, lang } = useApp();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const dur = (s: number) => (reduce ? 0 : s);

  return (
    <section className="pt-10" aria-labelledby="letter-hint" data-testid="love-letter" data-open={open}>
      <p id="letter-hint" className="text-center text-[12.5px] text-ink-2">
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
        {/* 便箋（開くと少し上に出る） */}
        <motion.span
          className="absolute inset-x-[7%] top-[8%] bottom-[6%] rounded-[6px] bg-[#fffdf8] shadow-[0_2px_6px_rgba(0,0,0,.08)]"
          initial={false}
          animate={{ y: open ? "-34%" : "0%" }}
          transition={{ duration: dur(0.55), delay: open ? dur(0.3) : 0, ease: [0.2, 0.8, 0.2, 1] }}
          aria-hidden
        >
          <span className="f-script absolute inset-x-0 top-[12%] text-center text-[17px] text-rose-text">{LETTER.title}</span>
        </motion.span>
        {/* 封筒の前（ポケット） */}
        <span
          className="absolute inset-0 rounded-[10px] bg-[linear-gradient(180deg,#e6c7c8,#dcb6b8)] [clip-path:polygon(0_32%,50%_66%,100%_32%,100%_100%,0_100%)]"
          aria-hidden
        />
        {/* ふた */}
        <motion.span
          className="absolute inset-x-0 top-0 h-[62%] origin-top rounded-t-[10px] bg-[linear-gradient(180deg,#d4a7aa,#c9989c)] [clip-path:polygon(0_0,100%_0,50%_100%)]"
          style={{ zIndex: open ? 0 : 3 }}
          initial={false}
          animate={{ rotateX: open ? 180 : 0 }}
          transition={{ duration: dur(0.5), ease: [0.4, 0, 0.2, 1] }}
          aria-hidden
        />
        {/* 封蝋（ハート） */}
        <motion.span
          className="absolute left-1/2 top-[62%] z-[4] flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#b8707c,#8e4a57)] shadow-[0_3px_8px_rgba(80,30,40,.4)]"
          initial={false}
          animate={{ opacity: open ? 0 : 1, scale: open ? 0.6 : 1 }}
          transition={{ duration: dur(0.25) }}
          aria-hidden
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="#f6dde1">
            <path d="M12 20.5s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.4-7.5 10-7.5 10z" />
          </svg>
        </motion.span>
        {/* 開けたときだけ、小さなハートが一度だけふわっと上がる */}
        {open && !reduce && (
          <span className="pointer-events-none absolute left-1/2 top-[40%] z-[5]" aria-hidden>
            {[-46, -20, 6, 30, 52].map((x, i) => (
              <span
                key={x}
                className="float-heart absolute text-rose"
                style={{ left: x, animationDelay: `${0.35 + i * 0.09}s`, fontSize: 11 + (i % 3) * 3 }}
              >
                ♥
              </span>
            ))}
          </span>
        )}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.article
            id="love-letter-body"
            key="letter"
            initial={reduce ? false : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -8, transition: { duration: 0.2 } }}
            transition={{ duration: 0.5, delay: reduce ? 0 : 0.55, ease: [0.2, 0.8, 0.2, 1] }}
            className="letter-paper relative mx-auto mt-5 w-full max-w-[400px] rounded-[6px] px-6 pb-7 pt-6 shadow-[0_20px_44px_-24px_rgba(59,43,48,.45)]"
            data-testid="letter-body"
            lang={lang}
          >
            <h3 className="f-script text-[30px] leading-tight text-rose-text">{LETTER.title}</h3>
            <div className="mt-3 space-y-3 text-[15px] leading-[1.95] text-ink-1">
              {LETTER.body[lang].map((p, i) =>
                i === LETTER.body[lang].length - 1 ? (
                  <p key={i} className="pt-2 text-right text-[18px] text-rose-text">
                    <span className="f-hand">{p}</span>
                  </p>
                ) : (
                  <p key={i}>{p}</p>
                ),
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="press mx-auto mt-6 flex min-h-11 items-center rounded-full border border-hair bg-white/70 px-5 text-[13px] font-semibold text-ink-2"
              data-testid="letter-close"
            >
              {t.home.letterClose}
            </button>
          </motion.article>
        )}
      </AnimatePresence>
    </section>
  );
}
