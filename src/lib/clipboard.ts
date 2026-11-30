/**
 * テキストをクリップボードにコピーする。
 * navigator.clipboard が使えない環境（http接続、古いiOS等）では
 * textarea + execCommand('copy') にフォールバックする（iOS Safari 対策込み）。
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* フォールバックへ */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    // iOS でズームやスクロールが起きないよう画面外に置き、font-size を 16px 以上にする
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "-9999px";
    ta.style.fontSize = "16px";
    document.body.appendChild(ta);
    const range = document.createRange();
    range.selectNodeContents(ta);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    sel?.removeAllRanges();
    return ok;
  } catch {
    return false;
  }
}
