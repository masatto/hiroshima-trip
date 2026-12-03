"use client";

import { useStory } from "@/i18n/story";
import { toJst } from "@/lib/time";

/** ?now= で日時を指定しているときに出る小さな表示（確認用） */
export default function PreviewBadge({ now }: { now: Date }) {
  const { s } = useStory();
  const { date, hour, minute } = toJst(now);
  const exit = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("now");
    window.location.href = url.toString();
  };
  return (
    <div
      className="glass fixed left-[max(0.75rem,env(safe-area-inset-left))] top-[max(0.75rem,env(safe-area-inset-top))] z-40 flex items-center gap-2 rounded-full py-1 pl-3 pr-1 text-[11px] text-white"
      data-testid="preview-badge"
    >
      <span className="font-latin tracking-[0.2em] text-gold">{s.preview.label}</span>
      <span className="font-latin tabular-nums">
        {date.slice(5).replace("-", ".")} {String(hour).padStart(2, "0")}:{String(minute).padStart(2, "0")}
      </span>
      <button type="button" onClick={exit} className="min-h-8 rounded-full bg-white/15 px-2.5" aria-label={s.preview.exit}>
        ×
      </button>
    </div>
  );
}
