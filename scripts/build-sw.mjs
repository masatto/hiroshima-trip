// ビルド後に out/sw.js を作る：オフライン用に保存するファイル一覧とバージョンを埋め込む。
// パスは Service Worker のスコープ（GitHub Pages のサブパス）からの相対パスにする。
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const out = join(process.cwd(), "out");
const COVER_IMAGES = /^images\/spots\/(hiroshima-river|miyajima-pagoda|hiroshima-castle|itsukushima)-640\.webp$/;

async function walk(dir) {
  const list = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) list.push(...(await walk(p)));
    else list.push(p);
  }
  return list;
}

const files = (await walk(out)).map((p) => relative(out, p).split(sep).join("/"));
const precache = [];
for (const f of files.sort()) {
  if (f === "sw.js" || f.startsWith("404") || f === ".nojekyll") continue;
  if (f.endsWith("index.html")) precache.push(f.slice(0, -"index.html".length)); // "" や "hearing/"
  else if (f.endsWith(".txt")) precache.push(f);
  else if (/^_next\/static\/.*\.(js|css)$/.test(f)) {
    // 背景地図（MapLibre、約1MB）はオフラインでは使わない（概略図に切り替える）ので事前に保存しない
    const body = await readFile(join(out, f), "utf8");
    if (body.length > 400_000 && body.includes("maplibregl")) continue;
    precache.push(f);
  }
  else if (/^[^/]+\.(png|svg|webmanifest)$/.test(f)) precache.push(f);
  // 各日のカバー写真とホームのポラロイドの小さい版だけ（約 40〜60KB ずつ）。ほかの写真は見たときに保存する
  else if (COVER_IMAGES.test(f)) precache.push(f);
}

// 内容が変わったときだけバージョンが変わる（古いキャッシュは有効化時に削除される）
const hash = createHash("sha256");
for (const f of precache) {
  const path = f === "" || f.endsWith("/") ? join(out, f, "index.html") : join(out, f);
  hash.update(f).update(await readFile(path));
}
const version = hash.digest("hex").slice(0, 12);

const template = await readFile(join(process.cwd(), "public", "sw.js"), "utf8");
if (!template.includes('"__VERSION__"') || !template.includes("const PRECACHE = [];")) throw new Error("sw.js template markers not found");
const sw = template.replace('"__VERSION__"', JSON.stringify(version)).replace("const PRECACHE = [];", `const PRECACHE = ${JSON.stringify(precache, null, 0)};`);
await writeFile(join(out, "sw.js"), sw);
console.log(`sw.js: version ${version}, ${precache.length} files precached`);
