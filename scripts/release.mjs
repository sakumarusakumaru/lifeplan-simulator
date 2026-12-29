// 2つのサイト（Vercel の完成版と、Cloudflare の新しいサイト）をまとめて公開する。片方だけ新しくなるのを防ぐ。
//
//   npm run release          公開する（main のコミット済みの内容）
//   npm run release:check    公開はせず、送る前の確認だけ通す（コミット前でも使える）
//   npm run release:status   いま両方に出ている版を見る
//
// 順番: 送る前の確認（main か・ログイン・テスト・型・両方のビルド）→ GitHub に push（Vercel が自動で公開）
//       → Vercel が新しい版になるのを待つ → Cloudflare に送る → 両方が同じ版か確かめる
// 送る前の確認で1つでも落ちたら、どちらにも送らない。Vercel が失敗したら、Cloudflare にも送らない。
// 版は、ページの <meta name="build"> に入るコミットの番号で見分ける（app/layout.tsx）
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SITES = { Vercel: "https://lifeplan-simulator-jp.vercel.app", Cloudflare: "https://gachi-lifeplan.pages.dev" };
const CF_PROJECT = "gachi-lifeplan";
// 新しいサイトがあるアカウント（gachi.lifeplan@gmail.com）。wrangler は前に使ったアカウントを覚えていて、
// ログインし直してもそちらを見に行くことがあるので、番号で固定する（秘密の値ではない）
const CF_ENV = { CLOUDFLARE_ACCOUNT_ID: "128e749a72a5be51cc41ec10a764684f" };
const bin = (n) => join(ROOT, "node_modules/.bin", n);
const mode = process.argv[2] ?? "";
if (!["", "--check", "--status"].includes(mode)) throw new Error(`知らない指定です: ${mode}`);

const say = (s) => console.log(s);
class Stop extends Error {}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function run(cmd, args, { cwd = ROOT, env = {} } = {}) {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("error", (e) => resolve({ ok: false, out: String(e) }));
    p.on("close", (code) => resolve({ ok: code === 0, out: out.trim() }));
  });
}
async function must(label, cmd, args, opt) {
  const r = await run(cmd, args, opt);
  if (!r.ok) throw new Stop(`${label} で失敗しました\n${r.out.split("\n").slice(-25).join("\n")}`);
  say(`  OK ${label}`);
  return r.out;
}
const git = async (...a) => {
  const r = await run("git", a);
  if (!r.ok) throw new Stop(`git ${a[0]} で失敗しました\n${r.out}`);
  return r.out;
};

// そのサイトに出ている版。印がない古い版は "印なし"、つながらないときは "つながらない"
async function liveBuild(url) {
  try {
    const r = await fetch(`${url}/lite?t=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
    if (!r.ok) return `エラー ${r.status}`;
    return (await r.text()).match(/<meta name="build" content="([^"]+)"/)?.[1] ?? "印なし";
  } catch {
    return "つながらない";
  }
}
async function waitFor(name, sha, minutes) {
  const end = Date.now() + minutes * 60_000;
  let now;
  do {
    now = await liveBuild(SITES[name]);
    if (now === sha) return say(`  OK ${name} が ${sha} になった`);
    await sleep(6_000);
  } while (Date.now() < end);
  throw new Stop(`${name} が ${minutes}分たっても新しい版になりません（いま: ${now}、出したい版: ${sha}）`);
}

async function status() {
  const head = await git("rev-parse", "--short=7", "HEAD");
  const live = await Promise.all(Object.entries(SITES).map(async ([n, u]) => [n, await liveBuild(u)]));
  say(`手元の最新: ${head}`);
  for (const [n, b] of live) say(`${n}: ${b}${b === head ? "（最新）" : ""}`);
  say(live.every(([, b]) => b === head) ? "両方とも最新です" : "そろっていません");
}

async function main() {
  if (mode === "--status") return status();
  const check = mode === "--check";

  say("1. 送る前の確認");
  const sha = await git("rev-parse", "--short=7", "HEAD");
  if (!check) {
    if ((await git("rev-parse", "--abbrev-ref", "HEAD")) !== "main") throw new Stop("main ではありません。main に切り替えてから公開してください");
    if (await git("status", "--porcelain")) throw new Stop("コミットしていない変更があります。コミットしてから公開してください");
    await git("fetch", "-q", "origin", "main");
    if ((await git("rev-list", "--count", "HEAD..origin/main")) !== "0") throw new Stop("GitHub のほうに、手元にない変更があります。先に取り込んでください");
  }

  // 部品がロックファイルと違っていたら入れ直す（隠しロックファイルに、入っている版が書いてある）
  const pkgs = (f) => (existsSync(join(ROOT, f)) ? JSON.parse(readFileSync(join(ROOT, f), "utf8")).packages : {});
  const have = pkgs("node_modules/.package-lock.json");
  const stale = Object.entries(pkgs("package-lock.json")).some(([k, v]) => k && !v.optional && !v.devOptional && !v.peer && have[k]?.version !== v.version);
  if (stale) await must("部品の入れ直し", "npm", ["ci", "--no-audit", "--no-fund"]);

  // Cloudflare に送れる状態か（ログインと、アカウントが合っているか）
  const cf = await run(bin("wrangler"), ["pages", "project", "list"], { cwd: tmpdir(), env: CF_ENV });
  const cfReady = cf.ok && cf.out.includes(CF_PROJECT);
  if (cfReady) say("  OK Cloudflare のログイン");
  else {
    const why = cf.ok ? `このアカウントに ${CF_PROJECT} がありません` : /authenticat|CLOUDFLARE_API_TOKEN|log ?in/i.test(cf.out) ? "Cloudflare にログインしていないか、別のアカウントです（npx wrangler login → gachi.lifeplan@gmail.com で Allow）" : `Cloudflare を確認できません\n${cf.out.slice(-800)}`;
    if (!check) throw new Stop(why);
    say(`  未 ${why}`);
  }

  // 途中で1つ落ちても、もう片方が終わるのを待ってから止める
  const tests = await Promise.allSettled([must("テスト", "npm", ["test"]), must("型の検査", bin("tsc"), ["--noEmit"])]);
  const bad = tests.find((t) => t.status === "rejected");
  if (bad) throw bad.reason;
  // 同じ .next を使うので、ビルドは1つずつ。Cloudflare 用を後にして out/ を残す
  const env = { BUILD_SHA: check ? "check" : sha };
  await must("Vercel 用のビルド", "npm", ["run", "build"], { env });
  await must("Cloudflare 用のビルド", "npm", ["run", "build:cf"], { env });
  if (!readFileSync(join(ROOT, "out/lite.html"), "utf8").includes(`<meta name="build" content="${env.BUILD_SHA}"`)) throw new Stop("書き出したページに版の印がありません（app/layout.tsx）");

  if (check) {
    say(cfReady ? "\n確認はすべて通りました。公開はしていません" : "\nCloudflare のログインのほかは通りました。公開はしていません");
    if (!cfReady) process.exitCode = 1;
    return;
  }

  say("2. Vercel（GitHub に push）");
  await must("push", "git", ["push", "origin", "main"]);
  await waitFor("Vercel", sha, 8);

  say("3. Cloudflare");
  // このフォルダの wrangler.jsonc は別の試し用なので、読まれない場所で動かす
  await must("送る", bin("wrangler"), ["pages", "deploy", join(ROOT, "out"), "--project-name", CF_PROJECT, "--branch", "main", "--commit-hash", await git("rev-parse", "HEAD"), "--commit-message", `release ${sha}`], { cwd: tmpdir(), env: CF_ENV });
  await waitFor("Cloudflare", sha, 3);

  say("4. 仕上げの確認");
  await status();
}

main().catch((e) => {
  console.error(`\n止まりました: ${e instanceof Stop ? e.message : e.stack}`);
  process.exitCode = 1;
});
