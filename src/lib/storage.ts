/** localStorage の読み書き（プライベートブラウズ等で失敗しても落ちないようにする） */
export const STORAGE_KEYS = {
  lang: "hiroshima-trip:lang",
  answers: "hiroshima-trip:answers:v1",
} as const;

export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* 保存できない環境では何もしない */
  }
}
