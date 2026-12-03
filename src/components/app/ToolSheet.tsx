"use client";

import { useApp } from "@/i18n/app";
import BottomSheet from "./BottomSheet";
import ExploreView from "./ExploreView";
import FerryView from "./FerryView";
import type { Tool } from "./TodayBlocks";
import TideView from "./TideView";

/** 潮位・フェリー・周辺検索のボトムシート */
export default function ToolSheet({
  tool,
  onClose,
  tideMinute,
  ferryMinute,
  exploreArea,
}: {
  tool: Tool;
  onClose: () => void;
  /** 12/29 当日なら現在の分（それ以外は null） */
  tideMinute: number | null;
  ferryMinute: number | null;
  exploreArea: string;
}) {
  const { t } = useApp();
  const title = tool?.kind === "tide" ? t.tide.title : tool?.kind === "ferry" ? t.ferry.title : t.explore.title;
  const sub = tool?.kind === "tide" ? t.tide.place : tool?.kind === "ferry" ? t.ferry.dayLabel : t.explore.lead;

  return (
    <BottomSheet open={!!tool} onClose={onClose} labelledBy="tool-title" testId="tool-sheet">
      <div className="px-5 pt-7">
        <p className="text-[11.5px] text-ink-3">{sub}</p>
        <h2 id="tool-title" className="mb-4 mt-0.5 text-[22px] font-semibold leading-snug tracking-[-0.01em]">
          {title}
        </h2>
        {tool?.kind === "tide" && <TideView liveMinute={tideMinute} />}
        {tool?.kind === "ferry" && <FerryView nowMin={ferryMinute} initialDir={tool.dir} />}
        {tool?.kind === "explore" && <ExploreView defaultArea={tool.area ?? exploreArea} />}
      </div>
    </BottomSheet>
  );
}
