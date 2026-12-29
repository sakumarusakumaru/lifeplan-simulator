import type { Metadata } from "next";

// フォントは npm パッケージから自前で配信する（ビルド時に Google Fonts をダウンロードしないので、
// 取得失敗で Vercel のビルドが落ちることがない）。日本語は unicode-range で分割され、使う文字の分だけ読み込む
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-jp";

import { Analytics } from "@vercel/analytics/next";

import "./globals.css";

import { IS_CF } from "@/lib/site";

// どの版が公開されているかの印（コミットの番号）。2つのサイトがそろっているかを scripts/release.mjs が見る
const build = { build: (process.env.BUILD_SHA ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "dev").slice(0, 7) };

export const metadata: Metadata = IS_CF
  ? {
      title: "ライフプランシミュレーター｜100歳まで、お金はたりる？",
      description: "年齢と年収と毎月の生活費から、100歳までお金が足りるかを試算します。夫婦それぞれの税金・年金・NISA・住宅ローンまで。無料・登録なし。入力した数字はブラウザの外に出ません。",
      other: build,
    }
  : {
      title: "LifePlan Simulator",
      description: "人生のお金、ちゃんと描こう。あなたの今と、これからの暮らしを数字で見える化するシンプルなライフプランシミュレーター。",
      // vercel.app の完成版は検索に出さない（案内の中心は Cloudflare の新しいサイト。2026-11-29 さくまるさん決定）
      robots: { index: false, follow: false },
      other: build,
    };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
      className="h-full antialiased"
      data-site={IS_CF ? "cf" : undefined}
    >
      <body className="flex min-h-full flex-col">
        {children}
        {/* 個人を特定しないアクセス解析（Cookie なし。入力した数字は送らない）。プライバシーポリシー4章。
            新しいサイト（Cloudflare）は Cloudflare Web Analytics を Cloudflare の管理画面でオンにする（コードは要らない） */}
        {IS_CF ? null : <Analytics />}
      </body>
    </html>
  );
}
