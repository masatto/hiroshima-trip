"use client";

import { useStory } from "@/i18n/story";

export type NavTarget = "day-1" | "day-2" | "day-3" | "map" | "guide" | "stay";

/**
 * 画面下の小さなナビ。どこからでも DAY 01〜03・地図・ガイド・宿へ移動できる。
 * ヒーローを抜けるまでは隠しておく。
 */
export default function DayNav({
  active,
  visible,
  todayTarget,
  onJump,
}: {
  active: string | null;
  visible: boolean;
  todayTarget: string | null;
  onJump: (id: NavTarget) => void;
}) {
  const { s } = useStory();
  const items: { id: NavTarget; label: string; latin: boolean }[] = [
    { id: "day-1", label: "01", latin: true },
    { id: "day-2", label: "02", latin: true },
    { id: "day-3", label: "03", latin: true },
    { id: "map", label: s.nav.map, latin: false },
    { id: "guide", label: s.nav.guide, latin: false },
    { id: "stay", label: s.nav.stay, latin: false },
  ];
  return (
    <nav
      aria-label="Story"
      className={`fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-3 transition-[opacity,transform] duration-500 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
      }`}
      data-testid="day-nav"
      aria-hidden={!visible}
    >
      <ul className="glass flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full p-1 text-white shadow-[0_10px_40px_-10px_rgba(0,0,0,.5)] [scrollbar-width:none]">
        {items.map((it, i) => {
          const on = active === it.id;
          return (
            <li key={it.id} className="flex items-center">
              {i === 3 && <span aria-hidden className="mx-1 h-4 w-px bg-white/20" />}
              <a
                href={`#${it.id}`}
                tabIndex={visible ? 0 : -1}
                onClick={(e) => {
                  e.preventDefault();
                  onJump(it.id);
                }}
                aria-current={on ? "location" : undefined}
                className={`relative flex min-h-10 min-w-10 items-center justify-center whitespace-nowrap rounded-full px-3 transition-colors ${
                  it.latin ? "font-latin text-[15px] tracking-[0.06em]" : "text-[12px] font-medium"
                } ${on ? "bg-white text-night" : "text-white/80"}`}
                data-testid={`nav-${it.id}`}
              >
                {it.latin && <span className="sr-only">DAY </span>}
                {it.label}
                {todayTarget === it.id && (
                  <span aria-hidden className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
