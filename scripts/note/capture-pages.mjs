// 紹介・こだわり記事用に、主な画面を撮る（家族の例 f02 の入力で）。
// 使い方: node scripts/note/capture-pages.mjs <plans.json> <出力フォルダ>
import fs from "node:fs";
import path from "node:path";

const [plansPath, outDir] = process.argv.slice(2);
const ORIGIN = process.env.ORIGIN ?? "http://localhost:3000";
const plans = JSON.parse(fs.readFileSync(plansPath, "utf8"));
fs.mkdirSync(outDir, { recursive: true });
const plan = plans.find((f) => f.id.startsWith("f02")).variants[0].plan;

const list = await (await fetch("http://127.0.0.1:9333/json/list")).json();
const ws = new WebSocket(list.find((p) => p.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: `(async()=>{${expr}})()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? "eval error");
  return r.result?.result?.value;
};

const ui = { state: { open: {}, realValue: true, mcOn: false, confirmed: { "ch-settings": true, "ch-income": true, "ch-assets": true, "ch-expense": true }, unlocked: true }, version: 0 };
async function load(url, setup = true) {
  await send("Page.navigate", { url: `${ORIGIN}/privacy` });
  await sleep(2500);
  if (setup)
    await evaluate(`
      localStorage.clear();
      localStorage.setItem('lp_v4', ${JSON.stringify(JSON.stringify({ state: { plan }, version: 0 }))});
      localStorage.setItem('lp_ui_v4', ${JSON.stringify(JSON.stringify(ui))});
      localStorage.setItem('lp_consent_v1', new Date().toISOString());
      return true;`);
  await send("Page.navigate", { url: `${ORIGIN}${url}` });
  await sleep(5000);
}
async function viewport(file, { width = 1180, height = 1100, mobile = false } = {}) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile });
  await sleep(600);
  // 開発サーバーの「N」の印を消す
  await evaluate(`document.querySelectorAll('nextjs-portal').forEach(x=>x.remove()); return true;`);
  const r = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(outDir, file), Buffer.from(r.result.data, "base64"));
  console.log(file);
}
const scrollToText = (t, offset = 120) =>
  evaluate(`const el=[...document.querySelectorAll('h1,h2,h3,p,span,button')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(t)})); if(!el) return false; el.scrollIntoView({block:'start'}); window.scrollBy(0,-${offset}); await new Promise(r=>setTimeout(r,900)); return true;`);
const tab = (i) => evaluate(`document.querySelector('nav[aria-label="入力ブロック"]').querySelectorAll('button')[${i}].click(); await new Promise(r=>setTimeout(r,1200)); window.scrollTo(0,0); return true;`);

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1180, height: 1100, deviceScaleFactor: 2, mobile: false });

// 1. Lite（はじめての人）: 入力なしで開く
await load("/lite", false);
await evaluate(`localStorage.clear(); localStorage.setItem('lp_consent_v1', new Date().toISOString()); return true;`);
await send("Page.navigate", { url: `${ORIGIN}/lite` });
await sleep(4000);
await viewport("lite.png");

// 2. 入力（基本: 働き方）・収入（配偶者の勤務先）・資産（配偶者のNISA）・支出（ペアローン）
await load("/v6/detail");
await viewport("detail-basic.png");
await tab(1);
await scrollToText("給与・勤務先（配偶者）");
await viewport("detail-spouse-income.png");
await tab(2);
await scrollToText("配偶者のNISA");
await viewport("detail-spouse-assets.png");
await tab(3);
await scrollToText("ペアローンの合計と割合", 200);
await viewport("detail-pair-loan.png");
await scrollToText("年次サマリー", 80);
await viewport("year-table.png");

// 3. レポート（名義ごとの内訳・1年ごとの収支）
await load("/v6/result");
await viewport("result-top.png");
await scrollToText("名義ごとの内訳", 300);
await viewport("result-owner.png");
await scrollToText("1年ごとの収支", 80);
await viewport("result-cashflow.png");

// 4. 比較・もしも・のこす
await load("/v6/suggest");
await viewport("suggest.png");
await load("/v6/risk");
await viewport("risk.png");
await scrollToText("相続", 80);
await viewport("risk-inheritance.png");
await load("/v6/handover");
await viewport("handover.png");

// 5. スマホの画面
await load("/v6/detail");
await viewport("mobile-detail.png", { width: 390, height: 844, mobile: true });
ws.close();
