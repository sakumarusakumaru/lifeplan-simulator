"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { CARD, note } from "@/components/v4/frame";
import { FAMILIES, type Family } from "@/lib/v4/examples";
import type { PlanInput } from "@/lib/v4/calc/types";
import { usePlanStore } from "@/store/v4/plan-store";
import { useSecretStore } from "@/store/v4/secret-store";
import { useUiStore } from "@/store/v4/ui-store";

// note・X の記事「この家族の場合は？」から開くページ。/example?id=f02-pair-loan（&v=条件のid）
// その家族の数字を読み込んで、レポートを開く。自分の入力がすでにあるときは、上書きしてよいか先に聞く
export default function ExamplePage() {
  const router = useRouter();
  const hydrated = usePlanStore((s) => s.hydrated);
  const current = usePlanStore((s) => s.plan);
  const replace = usePlanStore((s) => s.replace);
  const setUnlocked = useUiStore((s) => s.setUnlocked);
  const confirm = useUiStore((s) => s.confirm);
  const [target, setTarget] = useState<{ fam: Family; plan: PlanInput; label: string } | null | undefined>(undefined);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const fam = FAMILIES.find((f) => f.id === q.get("id") || f.id.startsWith(`${q.get("id")}-`));
    if (!fam) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTarget(null);
      return;
    }
    const v = fam.variants.find((x) => x.id === q.get("v")) ?? fam.variants[0];
    setTarget({ fam, plan: v.patch(fam.plan), label: v.label });
  }, []);

  const open = () => {
    if (!target) return;
    replace(target.plan);
    useSecretStore.getState().clear();
    setUnlocked(true);
    for (const id of ["ch-settings", "ch-income", "ch-assets", "ch-expense"]) confirm(id);
    router.replace("/v6/result");
  };

  // 自分の入力がまだない人は、聞かずにそのまま開く
  const hasOwn = hydrated && !!current.selfBirth;
  useEffect(() => {
    if (hydrated && target && !hasOwn) open();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, target, hasOwn]);

  return (
    <main className="min-h-screen px-4 py-10" style={{ background: "#ffffff" }}>
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#0a0a0a]/50">LIFE PLAN SIMULATOR</p>
        {target === null ? (
          <div className="p-5" style={CARD}>
            <p className="text-sm font-bold">この例は見つかりませんでした</p>
            <Link href="/" className="mt-3 inline-block text-[12px] font-bold underline underline-offset-4">
              トップへ →
            </Link>
          </div>
        ) : !target || !hydrated || !hasOwn ? (
          <p className="text-[12px] text-[#0a0a0a]/60">読み込んでいます…</p>
        ) : (
          <div className="flex flex-col gap-3 p-5" style={CARD}>
            <p className="text-[11px] font-bold text-[#0a0a0a]/55">この家族の場合は？</p>
            <h1 className="text-lg font-bold leading-snug">{target.fam.title}</h1>
            <p className="text-[12px] text-[#0a0a0a]/70">条件: {target.label}</p>
            <div className="px-3 py-2 text-[12px] leading-relaxed" style={note("yellow")}>
              この家族の数字を読み込むと、いまこのブラウザに入っているあなたの入力は上書きされます。
              残しておきたいときは、先に右上の「メニュー」→「入力データを保存」でファイルに保存してください。
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={open} className="min-h-11 rounded-lg px-5 text-sm font-bold text-white" style={{ background: "var(--lp-primary)" }}>
                この家族の数字で開く
              </button>
              <Link href="/v6/detail" className="flex min-h-11 items-center rounded-lg px-5 text-sm font-bold" style={{ border: "1.5px solid #0a0a0a" }}>
                やめて、自分の入力に戻る
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
