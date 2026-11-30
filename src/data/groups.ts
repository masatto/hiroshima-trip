import type { GroupId, L10n } from "./types";

export const GROUPS: { id: GroupId; label: L10n; emoji: string }[] = [
  { id: "city", label: { ja: "広島市内", ko: "히로시마 시내" }, emoji: "🏙️" },
  { id: "miyajima", label: { ja: "宮島", ko: "미야지마" }, emoji: "⛩️" },
  { id: "etajima", label: { ja: "江田島", ko: "에타지마" }, emoji: "⛴️" },
  { id: "other", label: { ja: "その他のエリア", ko: "근교 여행지" }, emoji: "🗺️" },
  { id: "food", label: { ja: "広島グルメ", ko: "히로시마 맛집·먹거리" }, emoji: "🍽️" },
];

export const groupLabel = (id: GroupId): L10n =>
  GROUPS.find((g) => g.id === id)?.label ?? { ja: id, ko: id };
