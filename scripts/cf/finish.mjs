// 新しいサイト（Cloudflare）用に書き出した out/ の仕上げ。npm run build:cf のあとに自動で動く
//   1. 旧版（v1〜v5）・デザイン案（preview）のページを消す（新しいサイトでは v6 だけを使う）
//   2. Cloudflare の _redirects を置く（消したページと /v6 をトップ・入力へ）
import { existsSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = new URL("../../out/", import.meta.url).pathname;
if (!existsSync(OUT)) throw new Error("out/ がありません。先に STATIC_EXPORT=1 NEXT_PUBLIC_SITE=cf next build を動かしてください");

const OLD = ["v1", "v2", "v3", "v4", "v5", "preview"];
let removed = 0;
for (const name of readdirSync(OUT)) {
  const base = name.replace(/\.(html|txt)$/, "");
  if (OLD.includes(base)) {
    rmSync(join(OUT, name), { recursive: true, force: true });
    removed++;
  }
}

const lines = [
  ...OLD.flatMap((p) => [`/${p} / 302`, `/${p}/* / 302`]),
  "/v6 /v6/detail 302",
];
writeFileSync(join(OUT, "_redirects"), lines.join("\n") + "\n");
console.log(`out/ を仕上げました（旧版のファイル ${removed} 件を消し、_redirects を置きました）`);
