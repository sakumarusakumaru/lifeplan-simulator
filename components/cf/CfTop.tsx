"use client";

import Link from "next/link";

import { CfFooter } from "@/components/v4/Footer";
import { hasScreen } from "@/lib/site";
import { usePlanStore } from "@/store/v4/plan-store";

// 新しいサイト（Cloudflare）のトップ。答えを問う大きな見出し・3分で試す入口・いま使えること・これから足すもの
// デザインは lifeplan-cloudflare/design の見本1

const INK = "#1b1f24";

const NOW = [
  { no: "01", title: "入力", body: "はじめてならLite（14問・3分）。詳しい入力では、夫婦それぞれの働き方・NISA・iDeCo・住宅ローンの名義まで入れられます。" },
  { no: "02", title: "レポート", body: "100歳まで足りるかを一言で。資産の推移、1年ごとの収支、年次の表まで。" },
  { no: "03", title: "比較", body: "「生活費を月1万減らしたら」「2年長く働いたら」などを、いまのプランと並べて見られます。" },
];

const NEXT = [
  { key: "risk" as const, title: "もしも", body: "本人か配偶者が亡くなった場合の遺族年金や、保険がいくら要るか、相続税" },
  { key: "handover" as const, title: "のこす", body: "家族に渡す「お金の引き継ぎ書」。口座・ローン・保険と、亡くなったあとの手続きの順番" },
];

export function CfTop() {
  const hydrated = usePlanStore((s) => s.hydrated);
  const hasOwn = usePlanStore((s) => !!s.plan.selfBirth);
  const upcoming = NEXT.filter((n) => !hasScreen(n.key));

  return (
    <div className="min-h-screen bg-white" style={{ color: INK }}>
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-8">
        <Link href="/" className="min-w-0 text-[15px] font-extrabold tracking-[0.02em]">
          ライフプラン<span style={{ color: "var(--lp-primary)" }}>シミュレーター</span>
        </Link>
        <nav className="flex shrink-0 gap-1 whitespace-nowrap text-[13px] font-bold">
          <Link href="/lite" className="rounded-full px-3.5 py-2 text-white" style={{ background: INK }}>
            はじめる
          </Link>
          <Link href="/guide" className="rounded-full px-3.5 py-2 text-[#1b1f24]/60 hover:text-[#1b1f24]">
            使い方
          </Link>
          <a href="https://note.com/gachi_lifeplan" target="_blank" rel="noopener noreferrer" className="hidden rounded-full px-3.5 py-2 text-[#1b1f24]/60 hover:text-[#1b1f24] sm:inline">
            作った人
          </a>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-8">
        <section className="pb-10 pt-10 sm:pt-16">
          <h1 className="text-[clamp(34px,11vw,76px)] font-extrabold leading-[1.12] tracking-[-0.03em]">
            100歳まで、
            <br />
            お金はたりる？
          </h1>
          <p className="mt-6 text-[16px] leading-[1.8] text-[#1b1f24]/60 sm:text-[19px]">
            年齢と年収と毎月の生活費だけで、3分で答えが出ます。
            <br className="hidden sm:inline" />
            無料・登録なし。入力した数字は、このブラウザの外に出ません。
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/lite" className="inline-flex items-center gap-2 rounded-2xl px-7 py-4 text-[17px] font-extrabold text-white" style={{ background: "var(--lp-primary)" }}>
              3分で試す　→
            </Link>
            {hydrated && hasOwn ? (
              <Link href="/v6/result" className="inline-flex items-center rounded-2xl bg-white px-7 py-4 text-[17px] font-extrabold" style={{ border: "1.5px solid #e7eaee" }}>
                前回の続きを見る
              </Link>
            ) : (
              <Link href="/v6/detail" className="inline-flex items-center rounded-2xl bg-white px-7 py-4 text-[17px] font-extrabold" style={{ border: "1.5px solid #e7eaee" }}>
                詳しく入力する
              </Link>
            )}
          </div>

          <div className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            {[
              { b: "3分", t: "14問に答えるだけ。分からない数字は、だいたいでいい" },
              { b: "2人分", t: "夫婦それぞれの税金・年金・NISA・住宅ローンの名義" },
              { b: "150件以上", t: "計算のテスト。直すたびに全部確かめています" },
            ].map((f) => (
              <div key={f.b} className="rounded-[18px] px-6 py-5" style={{ background: "#f5f7f9" }}>
                <b className="block text-[34px] font-extrabold tabular-nums tracking-[-0.02em] sm:text-[40px]">{f.b}</b>
                <span className="text-[14px] text-[#1b1f24]/60">{f.t}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="py-10" style={{ borderTop: "1px solid #e7eaee" }}>
          <h2 className="text-[22px] font-extrabold tracking-[-0.01em] sm:text-[26px]">いま使えること</h2>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            {NOW.map((n) => (
              <div key={n.no} className="rounded-[18px] px-6 py-5" style={{ border: "1px solid #e7eaee" }}>
                <p className="text-[12px] font-bold tabular-nums text-[#1b1f24]/40">{n.no}</p>
                <p className="mt-1 text-[20px] font-extrabold">{n.title}</p>
                <p className="mt-2 text-[14px] leading-relaxed text-[#1b1f24]/65">{n.body}</p>
              </div>
            ))}
          </div>
        </section>

        {upcoming.length ? (
          <section className="py-10" style={{ borderTop: "1px solid #e7eaee" }}>
            <h2 className="text-[22px] font-extrabold tracking-[-0.01em] sm:text-[26px]">これから足すもの</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#1b1f24]/60">
              このシミュレーターは、まだ作っている途中です。次のものを、これから順に足していきます。足したら、ここと
              <a href="https://note.com/gachi_lifeplan" target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">
                note
              </a>
              ・
              <a href="https://x.com/gachi_lifeplan" target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">
                X
              </a>
              でお知らせします。
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              {upcoming.map((n) => (
                <div key={n.key} className="rounded-[18px] px-6 py-5" style={{ background: "#f5f7f9" }}>
                  <div className="flex items-center gap-2">
                    <p className="text-[20px] font-extrabold">{n.title}</p>
                    <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ background: "var(--lp-primary-soft)", color: "var(--lp-primary-dark)" }}>
                      準備中
                    </span>
                  </div>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#1b1f24]/65">{n.body}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section className="py-10" style={{ borderTop: "1px solid #e7eaee" }}>
          <h2 className="text-[22px] font-extrabold tracking-[-0.01em] sm:text-[26px]">使う前に</h2>
          <ul className="mt-4 flex flex-col gap-2 text-[14px] leading-relaxed text-[#1b1f24]/70">
            <li>・個人が作って公開している計算ツールです。特定の金融商品や保険はすすめません。</li>
            <li>・入力した数字は、このブラウザの中だけに保存します。サーバーには送りません。</li>
            <li>・結果は入力した条件にもとづく目安です。大事な判断は、専門家にご相談ください。</li>
          </ul>
          <p className="mt-4 flex gap-4 text-[13px] font-bold">
            <Link href="/terms" className="underline underline-offset-4">
              利用規約
            </Link>
            <Link href="/privacy" className="underline underline-offset-4">
              プライバシーポリシー
            </Link>
          </p>
        </section>
      </main>
      <CfFooter />
    </div>
  );
}
