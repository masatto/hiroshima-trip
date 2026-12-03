"use client";

import { useCallback, useEffect, useState } from "react";
import type { MapView } from "@/data/places";
import { getPlace } from "@/data/places";
import { DAYS } from "@/data/trip";
import Chapter from "@/components/story/Chapter";
import DayNav, { type NavTarget } from "@/components/story/DayNav";
import DetailSheet, { type SheetTarget } from "@/components/story/DetailSheet";
import Epilogue from "@/components/story/Epilogue";
import Guide from "@/components/story/Guide";
import Hero from "@/components/story/Hero";
import LangToggle from "@/components/story/LangToggle";
import PreviewBadge from "@/components/story/PreviewBadge";
import Prologue from "@/components/story/Prologue";
import Stay from "@/components/story/Stay";
import TripMap, { type MapFilter } from "@/components/story/TripMap";
import { getPeriodNow, getTimeOfDay, getTripPhase, useNow } from "@/lib/time";

const SPY: NavTarget[] = ["day-1", "day-2", "day-3", "map", "guide", "stay"];

export default function StoryPage() {
  const clock = useNow();
  const phase = clock ? getTripPhase(clock.now) : null;
  const todayIndex = phase?.kind === "during" ? phase.dayIndex : null;
  const nowPeriod = clock && todayIndex !== null ? getPeriodNow(clock.now) : null;

  const [sheet, setSheet] = useState<SheetTarget>(null);
  const [mapView, setMapView] = useState<MapView>("city");
  const [mapFilter, setMapFilter] = useState<MapFilter>(1);
  const [active, setActive] = useState<string | null>(null);
  const [navVisible, setNavVisible] = useState(false);
  const [topDark, setTopDark] = useState(true);

  // 旅行中は「今日」の地図を最初から選んでおく
  useEffect(() => {
    if (todayIndex === null) return;
    setMapFilter((todayIndex + 1) as MapFilter);
    if (todayIndex === 1) setMapView("miyajima");
  }, [todayIndex]);

  // 時間帯で小さなアクセント色を変える
  useEffect(() => {
    if (!clock) return;
    document.documentElement.dataset.tod = getTimeOfDay(clock.now);
  }, [clock]);

  // スクロール位置から、ナビの現在地・表示状態・右上ボタンの色を決める
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const hero = document.getElementById("top");
      setNavVisible(!!hero && hero.getBoundingClientRect().bottom < vh * 0.9);
      let cur: string | null = null;
      for (const id of SPY) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= vh * 0.45) cur = id;
      }
      const ep = document.getElementById("epilogue");
      if (ep && ep.getBoundingClientRect().top <= vh * 0.45) cur = null;
      setActive(cur);
      const under = document.elementFromPoint(window.innerWidth / 2, 28)?.closest("[data-dark]");
      setTopDark(under ? under.getAttribute("data-dark") === "true" : false);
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
  }, []);

  const jump = useCallback((id: string, opts?: { day?: number }) => {
    if (id === "map" && opts?.day) {
      setMapFilter(opts.day as MapFilter);
      if (opts.day !== 2) setMapView("city");
    }
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    // 移動先をスクリーンリーダーにも伝える
    el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
  }, []);

  const openPlace = (placeId: string) => {
    const pl = getPlace(placeId);
    setSheet(pl?.spotId ? { spotId: pl.spotId, placeId } : { placeId });
  };

  return (
    <div className="story">
      <a
        href="#prologue"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-night"
      >
        Skip
      </a>
      {clock?.preview && <PreviewBadge now={clock.now} />}
      <LangToggle dark={topDark} />

      <main>
        <Hero phase={phase} msLeft={phase?.kind === "before" ? phase.msLeft : null} onJump={jump} />
        <Prologue onJump={jump} todayIndex={todayIndex} />
        {DAYS.map((d) => (
          <Chapter
            key={d.index}
            day={d}
            isToday={todayIndex === d.index}
            nowPeriod={todayIndex === d.index ? nowPeriod : null}
            onOpen={(spotId) => setSheet({ spotId })}
            onMap={(day) => jump("map", { day })}
          />
        ))}
        <TripMap
          view={mapView}
          filter={mapFilter}
          onView={setMapView}
          onFilter={setMapFilter}
          onPlace={openPlace}
        />
        <Guide onOpen={(spotId) => setSheet({ spotId })} />
        <Stay />
      </main>
      <Epilogue phase={phase} />

      <DayNav
        active={active}
        visible={navVisible}
        todayTarget={todayIndex !== null ? `day-${todayIndex + 1}` : null}
        onJump={(id) => jump(id)}
      />
      <DetailSheet target={sheet} onClose={() => setSheet(null)} />
    </div>
  );
}
