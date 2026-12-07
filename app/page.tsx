"use client";

// トップ画面。タブで「ベクトル類似度デモ」と「RAGチャット」を切り替える。

import { useState } from "react";
import { RagChat } from "./_components/RagChat";
import { SimilarityDemo } from "./_components/SimilarityDemo";

type Tab = "similarity" | "chat";

export default function Page() {
  const [tab, setTab] = useState<Tab>("similarity");

  return (
    <main>
      <header>
        <h1>研修用RAG</h1>
        <p>
          {tab === "similarity"
            ? "文章を768次元のベクトルに変換し、意味の近さ（コサイン類似度）を数値で比べます。"
            : "公共建築工事標準仕様書(建築工事編)令和7年版の内容に答えます。"}
        </p>
      </header>

      <div className="tabs" role="tablist" aria-label="デモの切り替え">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "similarity"}
          className="tab"
          onClick={() => setTab("similarity")}
        >
          ベクトル類似度デモ
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "chat"}
          className="tab"
          onClick={() => setTab("chat")}
        >
          RAGチャット
        </button>
      </div>

      <div className="tab-panel" role="tabpanel" hidden={tab !== "similarity"}>
        <SimilarityDemo />
      </div>

      <div className="tab-panel" role="tabpanel" hidden={tab !== "chat"}>
        <RagChat active={tab === "chat"} />
      </div>
    </main>
  );
}
