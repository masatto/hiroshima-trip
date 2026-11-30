import type { Metadata, Viewport } from "next";
import { Gowun_Batang, Shippori_Mincho } from "next/font/google";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import { I18nProvider } from "@/i18n/I18nProvider";
import { AnswersProvider } from "@/lib/answers";
import { STORAGE_KEYS } from "@/lib/storage";
import "./globals.css";

// 見出し用の明朝体（日本語・韓国語）。本文は端末のシステムフォント。
const displayJa = Shippori_Mincho({
  weight: ["600"],
  subsets: ["latin"],
  variable: "--font-display-ja",
  preload: false,
  display: "swap",
});
const displayKo = Gowun_Batang({
  weight: ["700"],
  subsets: ["latin"],
  variable: "--font-display-ko",
  preload: false,
  display: "swap",
});

export const metadata: Metadata = {
  title: "우리 둘의 히로시마 여행 | ふたりの広島旅行",
  description: "ふたりの広島旅行 — 行きたい場所・食べたいものを選ぶヒアリングサイト",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fbf7f0",
};

// 保存済みの言語を描画前に <html lang> へ反映（フォントのちらつき防止）
const langScript = `try{var l=localStorage.getItem("${STORAGE_KEYS.lang}");if(l==="ja"||l==="ko")document.documentElement.lang=l}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${displayJa.variable} ${displayKo.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: langScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <I18nProvider>
          <AnswersProvider>
            <Header />
            <main className="mx-auto w-full max-w-2xl pb-[calc(5.5rem+env(safe-area-inset-bottom))]">{children}</main>
            <BottomNav />
          </AnswersProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
