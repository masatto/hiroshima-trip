#!/usr/bin/env python3
"""
Wikimedia Commons の写真をライセンスの範囲でローカルに保存し、用途別サイズの WebP に変換する。

- 入力: scripts/image-sources.json（key → Commons のサムネイル URL）
- 出力: public/images/spots/<key>-640.webp / <key>-1280.webp（元が小さい場合は元の幅まで）
- EXIF などのメタデータは保存しない（Pillow で画素だけを書き出す）
- 取得は 1 枚ずつ間隔を空けて行う（Commons への負荷と 429 を避ける）

使い方: python3 scripts/localize-images.py [--cache DIR]
"""
import hashlib, io, json, os, sys, time, urllib.request, urllib.error
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "images", "spots")
UA = "hiroshima-trip-image-localizer/1.0 (static personal travel page)"
WIDTHS = (640, 1280)

def fetch(url, cache):
    key = hashlib.md5(url.encode()).hexdigest()
    p = os.path.join(cache, key) if cache else None
    if p and os.path.exists(p):
        return open(p, "rb").read()
    for i in range(8):
        try:
            b = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60).read()
            if p: open(p, "wb").write(b)
            time.sleep(6)
            return b
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503): raise
            time.sleep(20 * (i + 1))
    raise SystemExit("failed: " + url)

def main():
    cache = None
    if "--cache" in sys.argv:
        cache = sys.argv[sys.argv.index("--cache") + 1]
        os.makedirs(cache, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    sources = json.load(open(os.path.join(ROOT, "scripts", "image-sources.json")))
    report = {}
    for key, urls in sources.items():
        im = None
        for u in urls:  # 大きい順に試す
            try:
                im = Image.open(io.BytesIO(fetch(u, cache))); im.load(); break
            except SystemExit: raise
            except Exception as e:
                print("skip", key, u, e, file=sys.stderr)
        if im is None: raise SystemExit("no source for " + key)
        im = im.convert("RGB")
        made = []
        for w in WIDTHS:
            ww = min(w, im.width)
            if made and ww <= made[-1][0]: continue
            h = round(im.height * ww / im.width)
            out = im.resize((ww, h), Image.LANCZOS) if ww != im.width else im
            name = f"{key}-{w}.webp" if ww == w else f"{key}-{ww}.webp"
            out.save(os.path.join(OUT, name), "WEBP", quality=72, method=6)  # exif は渡さない
            made.append((ww, name, os.path.getsize(os.path.join(OUT, name))))
        report[key] = {"w": im.width, "h": im.height, "files": made}
        print(key, im.size, [(m[0], m[2] // 1024) for m in made])
    json.dump(report, open(os.path.join(ROOT, "scripts", "image-local.json"), "w"), indent=1)

if __name__ == "__main__":
    main()
