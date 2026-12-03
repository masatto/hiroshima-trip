import type { Metadata } from "next";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "ふたりの広島旅行 · ヒアリング | 우리 둘의 히로시마 여행",
};

/** 既存のヒアリング機能（候補選択・質問・結果）。旅行サイトの補助ページとして残している。 */
export default function HearingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="hearing min-h-dvh bg-ivory text-ink">
      <Header />
      <main className="mx-auto w-full max-w-2xl pb-[calc(5.5rem+env(safe-area-inset-bottom))]">{children}</main>
      <BottomNav />
    </div>
  );
}
