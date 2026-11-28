// 家族の例を本物の画面（/v6/result）で表示して、グラフの部分を画像に切り出す。
// 使い方:
//   1. npx tsx scripts/note/dump-plans.ts <出力>/plans.json   … 家族と条件ごとの入力を書き出す
//   2. 開発サーバー（localhost:3000）と、--remote-debugging-port=9333 の headless Chrome を起動しておく
//   3. node scripts/note/capture.mjs <出力>/plans.json <画像の出力フォルダ>
import fs from "node:fs";
import path from "node:path";

const [plansPath, outDir] = process.argv.slice(2);
const ORIGIN = process.env.ORIGIN ?? "http://localhost:3000";
const plans = JSON.parse(fs.readFileSync(plansPath, "utf8"));
fs.mkdirSync(outDir, { recursive: true });

const list = await (await fetch("http://127.0.0.1:9333/json/list")).json();
const page = list.find((p) => p.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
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
const send = (method, params = {}) =>
  new Promise((r) => {
    const i = ++id;
    pending.set(i, r);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: `(async()=>{${expr}})()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? "eval error");
  return r.result?.result?.value;
};

await send("Page.enable");
// 縦を長くして、切り出すカードが画面の中に収まるようにする（画面の外を撮ると、グラフが描き直しの途中で白くなる）
await send("Emulation.setDeviceMetricsOverride", { width: 1180, height: 1800, deviceScaleFactor: 2, mobile: false });
await send("Page.navigate", { url: `${ORIGIN}/privacy` });
await sleep(4000);

// グラフのカード（見出しの文字で探す）を切り出す
async function shot(file, heading) {
  const rect = await evaluate(`
    document.querySelectorAll('nextjs-portal').forEach(x=>x.remove());
    // 同じ見出しは章の題名にもあるので、枠（カード）の中にあるものを選ぶ
    const isCard=(x)=>{ const st=getComputedStyle(x); return parseFloat(st.borderRadius)>=10 && parseFloat(st.borderTopWidth)>=1.5 && x.getBoundingClientRect().width>500; };
    let el=null;
    for (const h of [...document.querySelectorAll('span,p,h2,h3')].filter(x=>x.textContent.trim()===${JSON.stringify(heading)})) {
      let c=h; for(let i=0;i<6&&c;i++){ if(isCard(c)) break; c=c.parentElement; }
      if(c && isCard(c)) { el=c; break; }
    }
    if(!el) return null;
    el.scrollIntoView({block:'start'}); window.scrollBy(0,-90);
    for (let i=0;i<30;i++){ if (el.querySelectorAll('svg path').length>5) break; await new Promise(r=>setTimeout(r,200)); }
    await new Promise(r=>setTimeout(r,2200));
    const b=el.getBoundingClientRect(); return {x:b.left+window.scrollX, y:b.top+window.scrollY, w:b.width, h:b.height};
  `);
  if (!rect) return false;
  const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false, clip: { x: Math.max(0, rect.x - 10), y: Math.max(0, rect.y - 10), width: rect.w + 20, height: rect.h + 20, scale: 1 } });
  fs.writeFileSync(file, Buffer.from(r.result.data, "base64"));
  return true;
}

// 結果のまとめ（一言の答えと数字）
async function shotSummary(file) {
  const rect = await evaluate(`
    const h=[...document.querySelectorAll('h2,span,p')].find(x=>x.textContent.trim()==='結果のまとめ');
    if(!h) return null;
    let sec=h; for(let i=0;i<6&&sec;i++){ if(sec.tagName==='SECTION') break; sec=sec.parentElement; }
    sec.scrollIntoView({block:'start'}); window.scrollBy(0,-90);
    await new Promise(r=>setTimeout(r,800));
    const b=sec.getBoundingClientRect(); return {x:b.left+window.scrollX, y:b.top+window.scrollY, w:b.width, h:Math.min(b.height, 900)};
  `);
  if (!rect) return false;
  const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false, clip: { x: Math.max(0, rect.x - 10), y: Math.max(0, rect.y - 10), width: rect.w + 20, height: rect.h + 20, scale: 1 } });
  fs.writeFileSync(file, Buffer.from(r.result.data, "base64"));
  return true;
}

const ui = { state: { open: {}, realValue: true, mcOn: false, confirmed: { "ch-settings": true, "ch-income": true, "ch-assets": true, "ch-expense": true }, unlocked: true }, version: 0 };
const done = [];
for (const fam of plans) {
  for (const v of fam.variants) {
    const store = { state: { plan: v.plan }, version: 0 };
    await evaluate(`
      localStorage.setItem('lp_v4', ${JSON.stringify(JSON.stringify(store))});
      localStorage.setItem('lp_ui_v4', ${JSON.stringify(JSON.stringify(ui))});
      localStorage.setItem('lp_consent_v1', new Date().toISOString());
      return true;
    `);
    await send("Page.navigate", { url: `${ORIGIN}/v6/result` });
    await sleep(5000);
    const base = path.join(outDir, `${fam.id}__${v.id}`);
    const ok1 = await shotSummary(`${base}__summary.png`);
    const ok2 = await shot(`${base}__assets.png`, "資産の推移");
    const ok3 = await shot(`${base}__cashflow.png`, "1年ごとの収支");
    done.push({ fam: fam.id, v: v.id, summary: ok1, assets: ok2, cashflow: ok3 });
    console.log(fam.id, v.id, ok1, ok2, ok3);
  }
}
fs.writeFileSync(path.join(outDir, "captured.json"), JSON.stringify(done, null, 1));
ws.close();
