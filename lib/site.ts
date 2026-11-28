// どちらのサイト用に書き出すか。
//   main: vercel.app の完成版（今までどおり。何も設定しなければこちら）
//   cf:   Cloudflare に置く新しいサイト。デザインを変え、画面を少しずつ足していく「作っている途中」の版
//         ビルド: npm run build:cf（NEXT_PUBLIC_SITE=cf と STATIC_EXPORT=1 で静的に書き出す）
export const IS_CF = process.env.NEXT_PUBLIC_SITE === "cf";

// 新しいサイトで公開している画面。数か月かけて "risk"（もしも）→ "handover"（のこす）の順に足す。
// 「のこす」を足すときに有料化する（lifeplan-sns/README.md）
const CF_SCREENS: readonly Screen[] = [];

export type Screen = "risk" | "handover";

// その画面を出してよいか（完成版はいつも出す）
export const hasScreen = (s: Screen) => !IS_CF || CF_SCREENS.includes(s);

// 規約・ポリシーに書くサイトの名前
export const SITE_NAME = IS_CF ? "ライフプランシミュレーター" : "LIFE PLAN SIMULATOR";
