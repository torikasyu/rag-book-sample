"use client";

import Link from "next/link";
import { SimilarityDemo } from "../_components/SimilarityDemo";

export default function SimilarityPage() {
  return (
    <main>
      <header className="page-header">
        <div>
          <h1>ベクトル類似度デモ</h1>
          <p>文章を768次元のベクトルに変換し、意味の近さ（コサイン類似度）を数値で比べます。</p>
        </div>
        <Link href="/" className="nav-link">
          ← トップへ戻る
        </Link>
      </header>
      <SimilarityDemo />
    </main>
  );
}
