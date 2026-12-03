import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Gowun_Batang, Shippori_Mincho } from "next/font/google";
import ServiceWorker from "@/components/common/ServiceWorker";
import { I18nProvider } from "@/i18n/I18nProvider";
import { AnswersProvider } from "@/lib/answers";
import { assetPath } from "@/lib/assetPath";
import { STORAGE_KEYS } from "@/lib/storage";
import "./globals.css";

// 欧文ディスプレイ（HIROSHIMA — OUR STORY、章番号など）
const latin = Cormorant_Garamond({
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-latin",
  display: "swap",
});
// 見出し用の明朝体（日本語・韓国語）。本文は端末のシステムフォント。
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
  title: "HIROSHIMA — OUR STORY | 내 고향을, 너와 함께.",
  description: "僕の故郷を、君と。2026.12.28–12.30 ふたりの広島旅行",
  robots: { index: false, follow: false },
  manifest: assetPath("/manifest.webmanifest"),
  appleWebApp: { capable: true, title: "OUR STORY", statusBarStyle: "black-translucent" },
  icons: { apple: assetPath("/apple-touch-icon.png") },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#14110f",
};

// 保存済みの言語を描画前に <html lang> へ反映（フォントのちらつき防止）
// あわせて、動きを減らす設定でなければスクロール演出を有効にする（JSが動かない場合は全要素がそのまま見える）
const langScript = `try{var l=localStorage.getItem("${STORAGE_KEYS.lang}");if(l==="ja"||l==="ko")document.documentElement.lang=l}catch(e){}try{if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("motion-ok")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ko"
      className={`${latin.variable} ${displayJa.variable} ${displayKo.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: langScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <I18nProvider>
          <AnswersProvider>{children}</AnswersProvider>
        </I18nProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
