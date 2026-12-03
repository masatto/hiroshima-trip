"use client";

import { useState } from "react";
import { EXPLORE_AREAS, EXPLORE_CATEGORIES, exploreUrl, nearestArea, type ExploreArea } from "@/data/explore";
import { useApp } from "@/i18n/app";
import { useOnline } from "@/lib/online";
import { IconLocate, IconOffline, IconSearch } from "./Icons";

type Geo =
  | { kind: "idle" }
  | { kind: "locating" }
  | { kind: "near"; area: ExploreArea; m: number }
  | { kind: "far" }
  | { kind: "denied" }
  | { kind: "failed" }
  | { kind: "unsupported" };

/**
 * 周辺検索。カテゴリを押すと Google マップの検索（エリア名＋カテゴリ）を開く。
 * 位置情報は「現在地から探す」を押したときだけ求め、端末内で最寄りのエリアを選ぶのに使う。
 */
export default function ExploreView({ defaultArea }: { defaultArea: string }) {
  const { t, tx } = useApp();
  const online = useOnline();
  const [areaId, setAreaId] = useState<string | null>(defaultArea);
  const [geo, setGeo] = useState<Geo>({ kind: "idle" });
  const area = EXPLORE_AREAS.find((a) => a.id === areaId) ?? null;

  const locate = () => {
    if (!("geolocation" in navigator)) {
      setGeo({ kind: "unsupported" });
      return;
    }
    setGeo({ kind: "locating" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const near = nearestArea({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        if (near) {
          setGeo({ kind: "near", area: near.area, m: near.m });
          setAreaId(near.area.id);
        } else {
          setGeo({ kind: "far" });
          setAreaId(null);
        }
      },
      (err) => setGeo({ kind: err.code === err.PERMISSION_DENIED ? "denied" : "failed" }),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  };

  const dist = (m: number) => (m < 1000 ? `${Math.round(m / 50) * 50 || 50}m` : `${(m / 1000).toFixed(1)}km`);
  const message =
    geo.kind === "locating"
      ? t.explore.locating
      : geo.kind === "near"
        ? t.explore.near(tx(geo.area.name), dist(geo.m))
        : geo.kind === "far"
          ? t.explore.far
          : geo.kind === "denied"
            ? t.explore.denied
            : geo.kind === "failed"
              ? t.explore.failed
              : geo.kind === "unsupported"
                ? t.explore.unsupported
                : null;

  return (
    <div data-testid="explore-view">
      <button
        type="button"
        onClick={locate}
        disabled={geo.kind === "locating"}
        className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-ink-1 text-[14px] font-semibold text-white disabled:opacity-60"
        data-testid="explore-locate"
      >
        <IconLocate className={`h-[18px] w-[18px] ${geo.kind === "locating" ? "animate-pulse" : ""}`} />
        {geo.kind === "locating" ? t.explore.locating : t.explore.useLocation}
      </button>
      {message && geo.kind !== "locating" && (
        <p className="mt-2 text-center text-[12.5px] leading-relaxed text-ink-2" role="status" data-testid="explore-geo" data-geo={geo.kind}>
          {message}
        </p>
      )}

      <p className="mt-5 text-[11.5px] font-medium text-ink-3">{t.explore.area}</p>
      <div className="rail -mx-5 mt-0.5 scroll-px-5 gap-1.5 px-5 py-1.5" data-testid="explore-areas">
        {EXPLORE_AREAS.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setAreaId(a.id)}
            aria-pressed={areaId === a.id}
            className={`press hit min-h-9 flex-none whitespace-nowrap rounded-full px-3.5 [--hit:-4px_0] text-[13px] font-medium ${
              areaId === a.id ? "bg-ink-1 text-white" : "border border-hair bg-surface"
            }`}
            data-area={a.id}
          >
            {tx(a.name)}
          </button>
        ))}
        {geo.kind === "far" && (
          <button
            type="button"
            onClick={() => setAreaId(null)}
            aria-pressed={areaId === null}
            className={`press hit min-h-9 flex-none whitespace-nowrap rounded-full px-3.5 [--hit:-4px_0] text-[13px] font-medium ${
              areaId === null ? "bg-ink-1 text-white" : "border border-hair bg-surface"
            }`}
            data-area="anywhere"
          >
            {t.explore.anywhere}
          </button>
        )}
      </div>

      {!online && (
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-ink-1/[0.05] px-3 py-2.5 text-[12.5px] text-ink-2" data-testid="explore-offline">
          <IconOffline className="h-4 w-4 flex-none" />
          {t.explore.offline}
        </p>
      )}

      <ul className="mt-4 grid grid-cols-4 gap-2" data-testid="explore-categories">
        {EXPLORE_CATEGORIES.map((c) => (
          <li key={c.id}>
            <a
              href={exploreUrl(area, c)}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!online}
              onClick={(e) => !online && e.preventDefault()}
              className={`press flex aspect-square flex-col items-center justify-center gap-1.5 rounded-[18px] bg-surface text-center shadow-[inset_0_0_0_1px_var(--color-hair)] ${online ? "" : "opacity-40"}`}
              data-category={c.id}
            >
              <CategoryIcon id={c.id} />
              <span className="px-1 text-[11.5px] font-medium leading-tight">{tx(c.name)}</span>
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-3">
        <IconSearch className="mt-px h-3.5 w-3.5 flex-none" />
        <span>
          {t.explore.privacy}
        </span>
      </p>
    </div>
  );
}

function CategoryIcon({ id }: { id: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
    className: "h-6 w-6 text-ink-1",
    "aria-hidden": true,
  };
  const paths: Record<string, React.ReactNode> = {
    restaurant: <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 21V3c-2 1.5-3 4-3 7h3" />,
    cafe: <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9ZM16 11h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M11 3v3" />,
    izakaya: <path d="M8 4h8l-1 6a3 3 0 0 1-6 0L8 4ZM12 13v7M8.5 20h7M6 4h12" />,
    sights: <path d="M4 6h16M6 8.5h12M8 8.5V20M16 8.5V20M3.5 4.5c3 1 14 1 17 0" />,
    souvenir: <path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-1-3-5-3-5-1s5 1 5 1Zm0 0c1-3 5-3 5-1s-5 1-5 1Z" />,
    konbini: <path d="M4 9 5.5 4h13L20 9M4 9v11h16V9M4 9h16M10 20v-5h4v5" />,
    toilet: <path d="M7 6.5a1.5 1.5 0 1 0 0-.01M17 6.5a1.5 1.5 0 1 0 0-.01M5 10h4v5H8v5H6v-5H5zM15 10h4l1.5 6H19v4h-4v-4h-1.5z" />,
    transit: <path d="M7 4h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM5 11h14M8 21l1.5-4M16 21l-1.5-4M8.5 14h.01M15.5 14h.01" />,
  };
  return <svg {...common}>{paths[id]}</svg>;
}
