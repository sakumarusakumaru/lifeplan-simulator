// 家族と条件ごとの入力（PlanInput）を JSON に書き出す（capture.mjs が画面に読み込ませる）
import fs from "node:fs";

import { FAMILIES } from "../../lib/v4/examples";

const out = process.argv[2] ?? "plans.json";
const data = FAMILIES.map((f) => ({
  id: f.id,
  title: f.title,
  variants: f.variants.map((v) => ({ id: v.id, label: v.label, plan: v.patch(f.plan) })),
}));
fs.writeFileSync(out, JSON.stringify(data));
console.log(`${data.length} families, ${data.reduce((a, f) => a + f.variants.length, 0)} variants → ${out}`);
