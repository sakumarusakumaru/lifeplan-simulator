import type { NextConfig } from "next";

// STATIC_EXPORT=1 のときは静的なファイルだけを書き出す（Cloudflare に置く用。転送は Cloudflare 側の _redirects で）
const staticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(staticExport ? { output: "export" as const, images: { unoptimized: true } } : {}),
  // 旧版（ver1〜ver3）は古い制度の値で計算するので、本番では開かずにトップへ戻す。
  // 以前のデザイン案（/preview）も同じ。旧版の入力データは、標準版を初めて開いたときに引き継ぐ
  ...(staticExport ? {} : { redirects }),
};

async function redirects() {
  return ["/v1", "/v2", "/v3", "/preview"].flatMap((p) => [
    { source: p, destination: "/", permanent: false },
    { source: `${p}/:path*`, destination: "/", permanent: false },
  ]);
}

export default nextConfig;

import('@opennextjs/cloudflare').then(m => m.initOpenNextCloudflareForDev());
