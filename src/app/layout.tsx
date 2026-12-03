import type { Metadata, Viewport } from "next";
import { Gowun_Batang, Inter, Shippori_Mincho } from "next/font/google";
import ServiceWorker from "@/components/common/ServiceWorker";
import { I18nProvider } from "@/i18n/I18nProvider";
import { AnswersProvider } from "@/lib/answers";
import { assetPath } from "@/lib/assetPath";
import { STORAGE_KEYS } from "@/lib/storage";
import "./globals.css";

// 欧文・数字（タイトル、日付、カウントダウン）。和文・ハングルは端末のシステムフォント
const latin = Inter({
  subsets: ["latin"],
  variable: "--font-latin",
  display: "swap",
});
// 見出し用の明朝体（ヒアリング画面のみで使用）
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
  title: "HIROSHIMA 2026",
  description: "広島旅行 2026.12.28–12.30｜日程・地図・ガイド・宿",
  robots: { index: false, follow: false },
  manifest: assetPath("/manifest.webmanifest"),
  appleWebApp: { capable: true, title: "HIROSHIMA 2026", statusBarStyle: "default" },
  icons: { apple: assetPath("/apple-touch-icon.png") },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f4f2ed",
};

// 保存済みの言語を描画前に <html lang> へ反映（フォントのちらつき防止）
const langScript = `try{var l=localStorage.getItem("${STORAGE_KEYS.lang}");if(l==="ja"||l==="ko")document.documentElement.lang=l}catch(e){}`;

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
