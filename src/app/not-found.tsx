import Link from "next/link";

// 存在しないURLを開いたときのページ（言語設定の読み込み前でも読めるよう日韓併記）
export default function NotFound() {
  return (
    <div className="space-y-5 px-4 pt-16 text-center">
      <p className="text-5xl" aria-hidden>
        🗺️
      </p>
      <h1 className="font-display text-[22px] text-wine">
        페이지를 찾을 수 없어요
        <span className="mt-1 block text-[16px] text-muted">ページが見つかりません</span>
      </h1>
      <Link href="/" className="inline-block rounded-2xl bg-wine px-6 py-3 text-[15px] font-bold text-white">
        처음으로 / トップへ
      </Link>
    </div>
  );
}
