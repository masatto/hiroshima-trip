"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import AppHeader from "@/components/app/AppHeader";
import Dock, { TABS, type Tab } from "@/components/app/Dock";
import GuideView from "@/components/app/GuideView";
import HomeView from "@/components/app/HomeView";
import MapPanel from "@/components/app/MapPanel";
import MapView from "@/components/app/MapView";
import Sheet, { type SheetTarget } from "@/components/app/Sheet";
import StatusBar from "@/components/app/StatusBar";
import StayView from "@/components/app/StayView";
import { viewsOf } from "@/components/app/stops";
import { type Tool } from "@/components/app/TodayBlocks";
import ToolSheet from "@/components/app/ToolSheet";
import TripView from "@/components/app/TripView";
import { openEditor } from "@/components/planner/bus";
import PlannerHost from "@/components/planner/PlannerHost";
import { FERRY_DATE } from "@/data/ferry";
import { TIDE_DATE } from "@/data/tide";
import { getPlace, type MapView as View } from "@/data/places";
import type { TripDay } from "@/data/trip";
import { dayStops } from "@/lib/plan/select";
import { useTrip } from "@/lib/plan/store";
import { useApp } from "@/i18n/app";
import {
  getPeriodNow,
  getTripPhase,
  jstMinutes,
  toJst,
  useNow,
} from "@/lib/time";
import { dayWeather, useForecast, weatherWanted } from "@/lib/weather";

const tabFromHash = (): Tab | null => {
  const h = window.location.hash.replace("#", "") as Tab;
  return TABS.includes(h) ? h : null;
};

const SHEET_STATE = "hiroshimaSheet";
const isSheetEntry = () =>
  !!(history.state as Record<string, unknown> | null)?.[SHEET_STATE];

/** その日の地図で最初に見せるエリア（宮島がある日は宮島） */
const defaultView = (day: TripDay): View =>
  viewsOf(day).has("miyajima") ? "miyajima" : "city";

export default function Home() {
  const { setLang } = useApp();
  // 旅行計画（端末の保存データ。なければ初期計画）。日程・地図・LIVE・ホームで共通
  const { days: DAYS } = useTrip();
  const daysRef = useRef(DAYS);
  daysRef.current = DAYS;
  const reduce = useReducedMotion();
  const clock = useNow();
  const phase = clock ? getTripPhase(clock.now) : null;
  const todayDay = phase?.kind === "during" ? phase.dayIndex + 1 : null;
  const nowPeriod = clock && todayDay ? getPeriodNow(clock.now) : null;
  const today = clock ? toJst(clock.now).date : null;
  const nowMin = clock ? jstMinutes(clock.now) : null;
  // 天気は実時間で判断（予報は実際の今日から16日分しか取れない）
  const realNow = clock ? new Date() : null;
  const { state: weatherState } = useForecast(
    !!realNow && weatherWanted(realNow),
  );

  const [tab, setTab] = useState<Tab>("home");
  const [booted, setBooted] = useState(false);
  const [day, setDay] = useState(1);
  const [dir, setDir] = useState(0);
  const [view, setView] = useState<View>("city");
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState<SheetTarget>(null);
  const [tool, setTool] = useState<Tool>(null);
  const scrollMemo = useRef<Partial<Record<Tab, number>>>({});
  // 切り替えアニメーション中の古い画面から呼ばれても、常に最新の日付を使う
  const dayRef = useRef(day);
  dayRef.current = day;

  // 旅行当日はブラウザのバーの色も暗く
  useEffect(() => {
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", todayDay ? "#3b2b30" : "#faf5ee");
  }, [todayDay]);

  // 旅行中は今日を選んでおく
  useEffect(() => {
    if (!todayDay) return;
    setDay(todayDay);
    setView(defaultView(daysRef.current[todayDay - 1]));
  }, [todayDay]);

  // （なし）=Home / #trip / #map / #guide / #stay（戻るボタンでタブを戻れる）
  useEffect(() => {
    const sync = () => setTab(tabFromHash() ?? "home");
    sync();
    // 最初の表示（#trip などで開いたとき）は、前の画面の退場アニメーションを待たずに切り替える
    setBooted(true);
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const go = useCallback(
    (next: Tab) => {
      if (next === tab) {
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        return;
      }
      scrollMemo.current[tab] = window.scrollY;
      // シート用の履歴の上からタブを移るときは、その履歴を置き換える（戻る1回で前の画面へ）
      const url =
        next === "home" ? location.pathname + location.search : `#${next}`;
      if (isSheetEntry()) history.replaceState(null, "", url);
      else history.pushState(null, "", url);
      setTab(next);
    },
    [tab, reduce],
  );

  // 地図は全画面なので、背面のページはスクロールさせない
  useEffect(() => {
    if (tab !== "map") return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [tab]);

  // タブを戻ったときは前回の位置へ
  useEffect(() => {
    const y = scrollMemo.current[tab] ?? 0;
    requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "auto" }));
  }, [tab]);

  const chooseDay = useCallback(
    (n: number) => {
      if (n < 1 || n > DAYS.length || n === day) return;
      setDir(n > day ? 1 : -1);
      setDay(n);
      setSelected(null);
      setView(defaultView(DAYS[n - 1]));
      if (tab === "trip") window.scrollTo({ top: 0, behavior: "auto" });
    },
    [day, tab, DAYS],
  );

  /** 地図タブで地点を表示する（日程・詳細シートから） */
  const showOnMap = useCallback(
    (placeId?: string, preferDay?: number) => {
      const day = dayRef.current;
      const DAYS = daysRef.current;
      if (placeId) {
        const has = (n: number) =>
          dayStops(DAYS[n - 1]).includes(placeId) || placeId === "hotel";
        const target = has(day)
          ? day
          : preferDay && has(preferDay)
            ? preferDay
            : DAYS.findIndex((d) => dayStops(d).includes(placeId)) + 1 || day;
        if (target !== day) {
          setDir(target > day ? 1 : -1);
          setDay(target);
        }
        const pl = getPlace(placeId);
        if (pl) setView(pl.view);
        setSelected(placeId);
      } else {
        setView((v) => (viewsOf(DAYS[day - 1]).has(v) ? v : defaultView(DAYS[day - 1])));
      }
      setSheet(null);
      scrollMemo.current.map = 0;
      go("map");
    },
    [go],
  );

  // シートを開いている間は履歴を1つ積み、戻る操作（iPhone の左端スワイプ）ではシートだけを閉じる
  const overlayOpen = !!sheet || !!tool;
  const overlayRef = useRef(overlayOpen);
  overlayRef.current = overlayOpen;
  // 自分で呼んだ history.back() の数（その popstate ではシートを閉じない）
  const pendingBack = useRef(0);
  const pushSheetEntry = () =>
    history.pushState({ [SHEET_STATE]: true }, "", location.href);
  useEffect(() => {
    if (isSheetEntry()) history.replaceState(null, "", location.href); // 再読み込み時の残り
    const onPop = () => {
      if (pendingBack.current > 0) {
        pendingBack.current--;
        // 取り除いている間に別のシートを開いていたら、積み直す
        if (overlayRef.current && !isSheetEntry()) pushSheetEntry();
        return;
      }
      if (!isSheetEntry()) {
        setSheet(null);
        setTool(null);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const overlayWas = useRef(false);
  useEffect(() => {
    if (overlayOpen && !overlayWas.current) {
      if (!isSheetEntry()) pushSheetEntry();
    } else if (!overlayOpen && overlayWas.current) {
      // ×・Esc・下スワイプで閉じたときは、積んだ履歴を取り除く
      if (isSheetEntry()) {
        pendingBack.current++;
        history.back();
      }
    }
    overlayWas.current = overlayOpen;
  }, [overlayOpen]);

  const openTool = useCallback((next: Tool) => {
    setSheet(null);
    setTool(next);
  }, []);

  const openPlace = (placeId: string) => {
    const pl = getPlace(placeId);
    setSheet(pl?.spotId ? { spotId: pl.spotId, placeId } : { placeId });
  };

  // 日程・地図は左右スワイプで日付を切り替え
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => {
      const el = e.target as HTMLElement;
      touch.current = el.closest(".rail, [data-testid=trip-map]")
        ? null
        : { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = touch.current;
      touch.current = null;
      if (!s) return;
      const dx = e.changedTouches[0].clientX - s.x;
      const dy = e.changedTouches[0].clientY - s.y;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8)
        chooseDay(day + (dx < 0 ? 1 : -1));
    },
  };

  const d = DAYS[day - 1];
  /** Home から日程の各日へ */
  const openDay = (n: number) => {
    if (n !== day) {
      setDir(n > day ? 1 : -1);
      setDay(n);
      setView(defaultView(DAYS[n - 1]));
      setSelected(null);
    }
    scrollMemo.current.trip = 0;
    go("trip");
  };
  const tripView = (dd: typeof d, n: number) => (
    <TripView
      day={dd}
      nowPeriod={nowPeriod}
      isToday={todayDay === n}
      onOpen={setSheet}
      onMap={showOnMap}
      onTool={openTool}
      weather={dayWeather(
        weatherState,
        dd.area,
        dd.date,
        realNow,
        todayDay === n,
      )}
      nowMin={today === dd.date ? nowMin : null}
    />
  );
  const fade =
    reduce || !booted
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          exit: { opacity: 0, y: -4 },
          transition: { duration: 0.22, ease: [0.2, 0.8, 0.2, 1] as const },
        };
  const slide = reduce
    ? {}
    : {
        initial: { opacity: 0, x: dir * 28 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: dir * -20 },
        transition: { duration: 0.26, ease: [0.2, 0.8, 0.2, 1] as const },
      };

  return (
    <div className="app">
      {tab !== "map" && (
        <AppHeader
          phase={phase}
          preview={clock?.preview ? clock.now : null}
          onLang={setLang}
          overlay={tab === "home" && !todayDay}
        />
      )}
      <StatusBar />

      <main
        className={`mx-auto pb-[calc(9.5rem+env(safe-area-inset-bottom))] ${tab === "home" && !todayDay ? "" : "max-w-5xl sm:px-6"}`}
        {...(tab === "trip" ? swipe : {})}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} {...fade}>
            {/* Home：旅行前・後は概要、旅行期間中は当日の LIVE 画面 */}
            {tab === "home" &&
              (todayDay ? (
                <div className="mx-auto max-w-xl" data-testid="home-live">
                  {tripView(DAYS[todayDay - 1], todayDay)}
                </div>
              ) : (
                <HomeView
                  phase={phase}
                  onDay={openDay}
                  onStay={() => go("stay")}
                />
              ))}
            {tab === "trip" && (
              <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-8">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={day} {...slide}>
                    {tripView(d, day)}
                  </motion.div>
                </AnimatePresence>
                {/* デスクトップでは日程の横に地図を常に表示 */}
                <aside className="hidden lg:block">
                  <div className="sticky top-[4.5rem] pt-3">
                    <MapPanel
                      day={day}
                      view={view}
                      selected={selected}
                      onSelect={setSelected}
                      onOpen={openPlace}
                      className="h-[calc(100dvh-7rem)] max-h-[720px] rounded-[22px]"
                    />
                  </div>
                </aside>
              </div>
            )}
            {tab === "guide" && (
              <div className="mx-auto max-w-xl">
                <GuideView onOpen={setSheet} />
              </div>
            )}
            {tab === "stay" && (
              <div className="mx-auto max-w-xl">
                <StayView onFerry={() => openTool({ kind: "ferry" })} onPrivate={() => openEditor({ kind: "private" })} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* 地図は全画面（main の外に置く：アニメーションの transform の影響を受けないように） */}
      {tab === "map" && (
        <MapView
          day={d}
          todayDay={todayDay}
          view={view}
          selected={selected}
          onDay={chooseDay}
          onView={(v) => {
            setView(v);
            setSelected(null);
          }}
          onSelect={setSelected}
          onOpen={openPlace}
        />
      )}

      <Dock
        tab={tab}
        day={day}
        todayDay={todayDay}
        onTab={go}
        onDay={chooseDay}
      />
      <Sheet
        target={sheet}
        onClose={() => setSheet(null)}
        onShowOnMap={showOnMap}
        onTide={() => openTool({ kind: "tide" })}
      />
      <ToolSheet
        tool={tool}
        onClose={() => setTool(null)}
        tideMinute={today === TIDE_DATE ? nowMin : null}
        ferryMinute={today === FERRY_DATE ? nowMin : null}
        exploreArea={d.exploreArea}
      />
      <PlannerHost />
    </div>
  );
}
