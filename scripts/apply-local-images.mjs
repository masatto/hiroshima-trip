// scripts/image-local.json（localize-images.py の出力）をもとに src/data/images.ts の src・srcSet をローカルの WebP に書き換える。
// credit・license・sourceUrl・focus などはそのまま残す。使い方: node scripts/apply-local-images.mjs
import { readFileSync, writeFileSync } from "node:fs";

const local = JSON.parse(readFileSync("scripts/image-local.json", "utf8"));
let src = readFileSync("src/data/images.ts", "utf8");
for (const [key, info] of Object.entries(local)) {
  const re = new RegExp(`("${key}": \\{\\n)([\\s\\S]*?)(\\n  \\},)`);
  const m = src.match(re);
  if (!m) { console.log("not in images.ts (add by hand):", key); continue; }
  const files = info.files.map(([w, name]) => ({ w, url: `/images/spots/${name}` }));
  const big = files[files.length - 1];
  let body = m[2]
    .replace(/    src: "[^"]*",/, `    src: "${big.url}",`)
    .replace(/    srcSet: \[[\s\S]*?\n    \],/, `    srcSet: [\n${files.map((f) => `      { w: ${f.w}, url: "${f.url}" },`).join("\n")}\n    ],`)
    .replace(/    ratio: [\d.]+,/, `    ratio: ${(info.w / info.h).toFixed(3)},`);
  src = src.replace(re, `$1${body}$3`);
}
writeFileSync("src/data/images.ts", src);
console.log("updated", Object.keys(local).length);
