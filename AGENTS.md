<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## 公開のきまり

- サイトは2つ（Vercel と Cloudflare）、コードは1つ。公開は `npm run release` だけを使う。main に直接 push すると Vercel だけが新しくなり、2つがずれる
- 2つの違いは `lib/site.ts` のスイッチで分ける。サイトごとのブランチやコピーは作らない

## 関連
- [[70_invention/lifeplan-simulator/README]]
- [[vs-self]]
- [[AnalyzeTool]]
- [[70_invention/Colothello/Unity/Library/PackageCache/com.unity.test-framework@1.1.33/CONTRIBUTING]]
