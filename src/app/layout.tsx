import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Dancing_Script, Gaegu, Inter, Klee_One } from "next/font/google";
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

// Romantic Edition：英字の見出し（セリフ体）、手書き風の英字（封筒・Made for you）、
// 手書き風のひとこと（日本語 Klee One／韓国語 Gaegu。使う画面でだけ読み込まれる）。本文は端末のシステムフォントのまま
const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const script = Dancing_Script({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-dscript",
  display: "swap",
});
const handJa = Klee_One({
  weight: ["600"],
  variable: "--font-hand-ja",
  display: "swap",
  preload: false,
});
const handKo = Gaegu({
  weight: ["400", "700"],
  variable: "--font-hand-ko",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Hiroshima, with you.",
  description: "君と一緒に旅する広島 · 너와 함께하는 히로시마｜2026.12.28–12.30 日程・地図・ガイド・宿",
  robots: { index: false, follow: false },
  manifest: assetPath("/manifest.webmanifest"),
  appleWebApp: { capable: true, title: "with you", statusBarStyle: "default" },
  icons: { apple: assetPath("/apple-touch-icon.png") },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#faf5ee",
};

// 保存済みの言語を描画前に <html lang> へ反映（フォントのちらつき防止）
const langScript = `try{var l=localStorage.getItem("${STORAGE_KEYS.lang}");if(l==="ja"||l==="ko")document.documentElement.lang=l}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ko"
      className={`${latin.variable} ${serif.variable} ${script.variable} ${handJa.variable} ${handKo.variable}`}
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
