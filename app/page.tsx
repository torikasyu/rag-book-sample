"use client";

// チャット画面。質問を /api/chat に送り、返ってきた回答と検索結果を表示する。

import { useChat } from "@ai-sdk/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ChatMessage, Hit } from "../lib/chat-types";

const EXAMPLES = [
  "埋戻しは何mmごとに締め固めますか",
  "タイル張り後の検査方法は",
  "コンクリートの湿潤養生の期間は",
  "社員食堂の営業時間は",
];

export default function Page() {
  const [input, setInput] = useState("");
  // useChat が、送信、ストリーミングの受信、メッセージの一覧の管理を受け持つ。
  const { messages, sendMessage, status, error } = useChat<ChatMessage>();
  const busy = status === "submitted" || status === "streaming";

  // 回答が伸びるたびに、画面の一番下まで送る。
  useEffect(() => {
    window.scrollTo({ top: document.body.scrollHeight });
  }, [messages]);

  function ask(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    sendMessage({ text: question });
    setInput("");
  }

  return (
    <main>
      <header className="page-header">
        <div>
          <h1>研修用RAG</h1>
          <p>公共建築工事標準仕様書(建築工事編)令和7年版の内容に答えます。</p>
        </div>
        <Link href="/similarity" className="nav-link">
          ベクトル類似度デモ →
        </Link>
      </header>

      {messages.length === 0 && (
        <section className="examples">
          <p>質問の例</p>
          {EXAMPLES.map((example) => (
            <button key={example} type="button" onClick={() => ask(example)}>
              {example}
            </button>
          ))}
        </section>
      )}

      {messages.map((message) => {
        // メッセージは「部品(parts)」の並び。文章と検索結果を取り出す。
        const text = message.parts
          .map((part) => (part.type === "text" ? part.text : ""))
          .join("");
        const hits = message.parts.flatMap((part) =>
          part.type === "data-hits" ? part.data.items : [],
        );

        if (message.role === "user") {
          return (
            <div key={message.id} className="question">
              {text}
            </div>
          );
        }
        return (
          <article key={message.id} className="answer">
            <h2>回答</h2>
            <p className="text">{text || "回答を作成しています…"}</p>
            {hits.length > 0 && <Hits hits={hits} />}
          </article>
        );
      })}

      {status === "submitted" && <p className="status">検索しています…</p>}
      {error && <p className="error">エラー: {error.message}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.currentTarget.value)}
          placeholder="仕様書について質問する"
          aria-label="質問"
        />
        <button type="submit" disabled={busy || !input.trim()}>
          送信
        </button>
      </form>
    </main>
  );
}

/**
 * PDF の該当ページを開くリンク。location は「p.60」の形なので、数字だけ取り出す。
 * 「#page=60」は、ブラウザの PDF 表示機能が解釈する。
 */
function pdfLink(hit: Hit): string {
  const page = hit.location.replace(/\D/g, "");
  return `/pdf/${encodeURIComponent(hit.path)}${page ? `#page=${page}` : ""}`;
}

/** LLM に渡したチャンクの一覧。行を開くと、チャンクの全文が見える。 */
function Hits({ hits }: { hits: Hit[] }) {
  return (
    <section className="hits">
      <h3>LLM に渡した資料(類似度の高い順)</h3>
      {hits.map((hit) => (
        <details key={hit.no}>
          <summary>
            <span className="no">[{hit.no}]</span>
            <span className="score">{hit.score.toFixed(3)}</span>
            <a
              className="location"
              href={pdfLink(hit)}
              target="_blank"
              rel="noreferrer"
              title="PDF のこのページを開く"
            >
              {hit.location}
            </a>
            <span className="head">{hit.text.replace(/\s+/g, " ").slice(0, 60)}…</span>
          </summary>
          <p className="source">
            出典: {hit.path} {hit.location}{" "}
            <a href={pdfLink(hit)} target="_blank" rel="noreferrer">
              PDF のこのページを開く
            </a>
          </p>
          <pre>{hit.text}</pre>
        </details>
      ))}
    </section>
  );
}
