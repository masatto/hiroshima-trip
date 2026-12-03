import type { Metadata } from "next";
import { Gowun_Batang, Shippori_Mincho } from "next/font/google";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";

// 見出し用の明朝体はヒアリング画面だけで使うので、ここで読み込む（旅行アプリの初回表示を軽くする）
const displayJa = Shippori_Mincho({
  weight: ["500", "600"],
  subsets: ["latin"],
  variable: "--font-display-ja",
  preload: false,
  display: "swap",
});
const displayKo = Gowun_Batang({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-display-ko",
  preload: false,
  display: "swap",
});

export const metadata: Metadata = {
  title: "ふたりの広島旅行 · ヒアリング | 우리 둘의 히로시마 여행",
};

/** 既存のヒアリング機能（候補選択・質問・結果）。旅行サイトの補助ページとして残している。 */
export default function HearingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`hearing min-h-dvh bg-ivory text-ink ${displayJa.variable} ${displayKo.variable}`}>
      <Header />
      <main className="mx-auto w-full max-w-2xl pb-[calc(5.5rem+env(safe-area-inset-bottom))]">{children}</main>
      <BottomNav />
    </div>
  );
}
