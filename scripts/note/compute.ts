// 家族の例を計算して、記事に書く数字を JSON と表にする。
// 使い方: npx tsx scripts/note/compute.ts <出力フォルダ>
import fs from "node:fs";
import path from "node:path";

import { planInheritance } from "../../lib/v4/calc/inheritance";
import { toRealValue } from "../../lib/v4/calc/realValue";
import { requiredCoverage, simulate } from "../../lib/v4/calc/simulate";
import type { PlanInput, YearlyResult } from "../../lib/v4/calc/types";
import { FAMILIES } from "../../lib/v4/examples";

const out = process.argv[2] ?? ".";
fs.mkdirSync(out, { recursive: true });
const man = (yen: number) => Math.round(yen / 10_000);
const fin = (r: YearlyResult) => r.ass.c + r.ass.nisa + r.ass.toku + r.ass.k + r.ass.g + r.ass.dc;

function summarize(plan: PlanInput) {
  const nominal = simulate(plan);
  const real = toRealValue(nominal, plan);
  const at = (age: number) => real.rows.find((r) => r.age === age);
  const pick = (age: number) => {
    const r = at(age);
    return r ? { age, fin: man(fin(r)), cash: man(r.ass.c), nw: man(r.nw), loan: man(r.hlBal) } : null;
  };
  const retire = Math.max(...(plan.jobs.length ? plan.jobs.map((j) => j.end) : [plan.curAge]));
  const minFin = real.rows.reduce((a, r) => (fin(r) < a.v ? { v: fin(r), age: r.age } : a), { v: Infinity, age: 0 });
  const r0 = nominal.rows[0];
  return {
    shortfallAge: nominal.shortfallAge,
    now: { income: man(r0.income), exp: man(r0.exp), inv: man(r0.inv), cf: man(r0.cf), tax: man(r0.taxWage) },
    at: [plan.curAge + 5, 40, 50, 60, 65, 70, 80, 90, 100].filter((a, i, l) => a >= plan.curAge && a <= 100 && l.indexOf(a) === i).map(pick).filter(Boolean),
    retireAge: retire,
    atRetire: pick(retire),
    minFin: { age: minFin.age, fin: man(minFin.v) },
    // 期間合計（名目）: 税・社保、住宅、教育、配当
    totals: {
      tax: man(nominal.rows.reduce((a, r) => a + r.taxWage, 0)),
      home: man(nominal.rows.reduce((a, r) => a + r.home, 0)),
      edu: man(nominal.rows.reduce((a, r) => a + r.edu, 0)),
      divNet: man(nominal.rows.reduce((a, r) => a + r.divGross - r.divTax, 0)),
      divTax: man(nominal.rows.reduce((a, r) => a + r.divTax, 0)),
      hlDeduct: man(nominal.rows.reduce((a, r) => a + r.hlDeduct, 0)),
      homeInterestish: man(nominal.rows.reduce((a, r) => a + r.homePay, 0)),
    },
    // 年ごとの手取り（名目）: 配偶者の働き方の比較などに使う
    yearly: nominal.rows.filter((r) => r.age % 5 === 0 || r.age === plan.curAge).map((r) => ({
      age: r.age,
      income: man(r.income),
      incSelf: man(r.incSelf),
      incSpouse: man(r.incSpouse),
      pubPen: man(r.pubPen),
      divNet: man(r.divGross - r.divTax),
      edu: man(r.edu),
      homePay: man(r.homePay),
      cf: man(r.cf),
    })),
    warnings: nominal.warnings.map((w) => w.text),
  };
}

const all: Record<string, unknown> = {};
const md: string[] = ["# 家族の例 — 計算結果（今の価値・万円）", "", "基準日 2026-12-01。物価1.5%・運用利回り4%・100歳まで。数字はシミュレーターのエンジンで計算した値。", ""];
for (const f of FAMILIES) {
  const res: Record<string, unknown> = {};
  md.push(`## ${f.id}`, "", f.title, "");
  if (f.note) md.push(`前提: ${f.note}`, "");
  md.push("| 条件 | 足りなくなる年齢 | 退職時の金融資産 | 65歳 | 80歳 | 100歳 | いちばん少ない年 |", "|---|---|---|---|---|---|---|");
  for (const v of f.variants) {
    const plan = v.patch(f.plan);
    const s = summarize(plan);
    res[v.id] = { label: v.label, ...s };
    const a = (age: number) => (s.at as { age: number; fin: number }[]).find((x) => x.age === age)?.fin ?? "–";
    md.push(`| ${v.label} | ${s.shortfallAge ?? "なし（100歳まで足りる）"} | ${s.atRetire?.fin ?? "–"}（${s.retireAge}歳） | ${a(65)} | ${a(80)} | ${a(100)} | ${s.minFin.fin}（${s.minFin.age}歳） |`);
  }
  md.push("");
  // 家族ごとの追加の数字
  if (f.id.startsWith("f12")) {
    const extra: Record<string, unknown> = {};
    const plan = f.plan;
    const rows = simulate(plan).rows;
    for (const age of [80, 85, 90]) {
      const row = rows.find((r) => r.age === age)!;
      const ip = planInheritance(plan, row, true, plan.kids.length);
      extra[`father${age}`] = ip;
    }
    const swapped = { ...plan, risk: { ...plan.risk, who: "spouse" as const } };
    extra.note = "father{age} は父がその年齢で亡くなった場合の一次・二次相続の試算";
    res.inheritance = JSON.parse(JSON.stringify(extra));
    void swapped;
  }
  if (f.id.startsWith("f14")) {
    // 配当込み4%のうち3.5%が配当とみなしたとき、年間配当（税引き前・名目）が100万円に届く年齢
    const reach: Record<string, number | null> = {};
    for (const v of f.variants) {
      const rows = simulate(v.patch(f.plan)).rows;
      const r = rows.find((x) => (x.ass.nisa + x.ass.toku) * 0.035 >= 100 * 10_000);
      reach[v.id] = r ? r.age : null;
    }
    res.dividend100Age = reach;
  }
  if (f.id.startsWith("f06") || f.id.startsWith("f02")) {
    const need = requiredCoverage({ ...f.plan, risk: { ...f.plan.risk, who: "self", deathAge: f.plan.curAge + 5 } });
    res.requiredCoverage = need === null ? null : man(need);
  }
  all[f.id] = { title: f.title, who: f.who, note: f.note ?? "", plan: f.plan, results: res };
}
fs.writeFileSync(path.join(out, "results.json"), JSON.stringify(all, null, 1));
fs.writeFileSync(path.join(out, "results.md"), md.join("\n"));
console.log(md.join("\n"));
