/**
 * 画像パスを解決する。
 * - 外部URL（https://…）はそのまま
 * - public/ 配下のパスには basePath を付ける（GitHub Pages のサブパス公開対応）
 */
export const assetPath = (p: string) =>
  /^https?:\/\//.test(p) ? p : `${process.env.NEXT_PUBLIC_BASE_PATH || ""}${p}`;
