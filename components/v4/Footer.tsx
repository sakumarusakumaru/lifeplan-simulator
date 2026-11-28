"use client";

import Link from "next/link";

import { IS_CF } from "@/lib/site";

export function Footer() {
  if (IS_CF) return <CfFooter />;
  return (
    <footer
      className="px-4 py-4 sm:px-8"
      style={{
        borderTop: "1.5px solid #0a0a0a",
        background: "#f0f0ee",
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-2">
        {/* 重要な免責 */}
        <div
          className="flex flex-col gap-1.5 rounded-lg px-3 py-2.5"
          style={{ background: "#fff8e7", border: "1.5px solid #cf7a4a40" }}
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#cf7a4a]">
            免責事項 ／ DISCLAIMER
          </p>
          <p className="text-[10px] leading-relaxed text-[#0a0a0a]/75">
            本サイトは個人運営の情報提供ツールです。運営者はFP・税理士・社労士・弁護士等の有資格者ではなく、
            <span className="font-bold">投資・保険・税務・法務に関する個別の助言は一切行いません</span>。
            計算結果は前提条件下の概算であり将来を保証しません。個別の意思決定は
            <span className="font-bold">登録のある専門家にご相談ください</span>。
            本サイトの利用により発生した損害について、運営者は一切の責任を負いません。
          </p>
        </div>

        {/* リンク行 */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1">
          <Link
            href="/terms"
            className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#0a0a0a]/65 hover:text-[#cf7a4a]"
          >
            利用規約
          </Link>
          <span className="text-[#0a0a0a]/25">·</span>
          <Link
            href="/privacy"
            className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#0a0a0a]/65 hover:text-[#cf7a4a]"
          >
            プライバシーポリシー
          </Link>
          <span className="text-[#0a0a0a]/25">·</span>
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#0a0a0a]/45">
            個人運営 / 個人データ送信なし
          </span>
          <span className="ml-auto text-[10px] text-[#0a0a0a]/35">
            © LIFE PLAN SIMULATOR
          </span>
        </div>
      </div>
    </footer>
  );
}

// 新しいサイト（Cloudflare）のフッター: 薄い地色に、免責とリンクを小さく
export function CfFooter() {
  return (
    <footer className="mt-10 px-4 py-8 sm:px-8" style={{ background: "#f5f7f9", borderTop: "1px solid #e7eaee" }}>
      <div className="mx-auto flex max-w-5xl flex-col gap-3 text-[12px] leading-relaxed text-[#1b1f24]/65">
        <p>
          ライフプランシミュレーターは、個人が作って公開している計算ツールです。作った人はFP・税理士などの資格を持っていません。
          投資・保険・税金について、個別の助言はしません。結果は入力した条件にもとづく目安で、将来を保証するものではありません。
          大事な判断は、専門家にご相談ください。
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-bold">
          <Link href="/terms" className="hover:underline">利用規約</Link>
          <Link href="/privacy" className="hover:underline">プライバシーポリシー</Link>
          <a href="https://note.com/gachi_lifeplan" target="_blank" rel="noopener noreferrer" className="hover:underline">作った人（note）</a>
          <a href="https://x.com/gachi_lifeplan" target="_blank" rel="noopener noreferrer" className="hover:underline">X</a>
          <span className="ml-auto font-normal text-[#1b1f24]/45">入力した数字は、このブラウザの外に出ません</span>
        </div>
      </div>
    </footer>
  );
}
