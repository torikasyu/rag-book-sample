"use client";

// ベクトル類似度デモ画面。
// scripts/01-embed.ts と scripts/02-store.ts で行っている「文章のベクトル化と類似度比較」をブラウザで試せる。

import Link from "next/link";
import { useState } from "react";

const STEP1_PRESET = [
  "コンクリートを打ち込んだ後は、湿潤状態を保って養生する。",
  "打設後のコンクリートは、乾燥しないよう水分を与え続ける。",
  "鉄筋の継手は、重ね継手又はガス圧接とする。",
  "今日の昼食はカレーライスにした。",
];

const STEP2_PRESET = [
  "コンクリートを打ち込んだ後は、散水やシートで覆い、湿潤状態を保って養生する。",
  "鉄筋の継手は、重ね継手、ガス圧接継手又は機械式継手とする。",
  "屋上の防水は、アスファルト防水の上に保護コンクリートを打設する。",
  "外壁のタイルは、張付け後に打診して浮きがないことを確認する。",
  "塗装は、下塗り、中塗り及び上塗りの順に行い、各工程で乾燥時間を確保する。",
  "根切りの底は、地盤を乱さないように平らに仕上げる。",
  "足場は、作業に必要な強度を有し、墜落防止の手すりを設ける。",
  "ガラスのはめ込みは、シーリング材を用いて水密性を確保する。",
];

type SimilarityResponse = {
  model: string;
  dimensions: number;
  taskType: string;
  sentences: string[];
  previews: number[][];
  matrix: number[][];
  pairs: { a: number; b: number; score: number }[];
  query: string | null;
  queryHits: { index: number; text: string; score: number }[] | null;
};

function label(i: number): string {
  return String.fromCharCode(65 + i);
}

function cellBg(score: number): string {
  const clamped = Math.max(0, Math.min(1, score));
  const alpha = Math.pow(clamped, 2) * 0.35;
  return `rgba(31, 95, 191, ${alpha.toFixed(3)})`;
}

export default function SimilarityPage() {
  const [text, setText] = useState(STEP1_PRESET.join("\n"));
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SimilarityResponse | null>(null);

  async function run() {
    const sentences = text
      .split("\n")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (sentences.length < 2) {
      setError("比較する文を2行以上入力してください。");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/similarity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sentences, query }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "エラーが発生しました。");
        return;
      }
      setResult(data as SimilarityResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "通信に失敗しました。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <header className="page-header">
        <div>
          <h1>ベクトル類似度デモ</h1>
          <p>文章を768次元のベクトルに変換し、意味の近さ（コサイン類似度）を数値で比べます。</p>
        </div>
        <Link href="/" className="nav-link">
          ← RAGチャットへ
        </Link>
      </header>

      <section className="sim-panel">
        <div className="sim-presets">
          <span>サンプル読込:</span>
          <button
            type="button"
            onClick={() => {
              setText(STEP1_PRESET.join("\n"));
              setQuery("");
            }}
          >
            step1 の例文（4件）
          </button>
          <button
            type="button"
            onClick={() => {
              setText(STEP2_PRESET.join("\n"));
              setQuery("打設したあと水で湿らせる");
            }}
          >
            step2 のサンプル（8件＋質問例）
          </button>
        </div>

        <label className="sim-label" htmlFor="sentences-input">
          比較する文章（1行に1文、2〜20件）
        </label>
        <textarea
          id="sentences-input"
          className="sim-textarea"
          rows={6}
          value={text}
          onChange={(e) => setText(e.currentTarget.value)}
        />

        <label className="sim-label" htmlFor="query-input">
          質問文で検索してみる（任意）
        </label>
        <div className="sim-actions">
          <input
            id="query-input"
            className="sim-input"
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            placeholder="例: 打設したあと水で湿らせる"
          />
          <button
            type="button"
            className="sim-submit"
            disabled={loading}
            onClick={run}
          >
            {loading ? "計算中…" : "ベクトル化して比較"}
          </button>
        </div>

        {error && <p className="error">{error}</p>}
      </section>

      {result && (
        <div className="sim-results">
          <p className="sim-meta">
            モデル: <code>{result.model}</code> / 次元数:{" "}
            <code>{result.dimensions}</code> / 用途:{" "}
            <code>{result.taskType}</code>
          </p>

          {result.query && result.queryHits && (
            <section className="sim-card">
              <h2>質問文との類似度（高い順）</h2>
              <p className="sim-query">質問: 「{result.query}」</p>
              <ul className="sim-list">
                {result.queryHits.map((hit) => (
                  <li key={hit.index}>
                    <span className="sim-badge">{label(hit.index)}</span>
                    <span className="sim-score">{hit.score.toFixed(3)}</span>
                    <span className="sim-bar-wrap">
                      <span
                        className="sim-bar"
                        style={{ width: `${Math.max(0, hit.score) * 100}%` }}
                      />
                    </span>
                    <span className="sim-text">{hit.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="sim-card">
            <h2>文どうしの類似度（総当たり表）</h2>
            <ul className="sim-legend">
              {result.sentences.map((s, i) => (
                <li key={i}>
                  <strong>{label(i)}:</strong> {s}
                </li>
              ))}
            </ul>
            <div className="sim-table-wrap">
              <table className="sim-table">
                <thead>
                  <tr>
                    <th />
                    {result.sentences.map((_, i) => (
                      <th key={i}>{label(i)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.matrix.map((row, i) => (
                    <tr key={i}>
                      <th>{label(i)}</th>
                      {row.map((score, j) => (
                        <td
                          key={j}
                          style={{ background: cellBg(score) }}
                          className={i === j ? "sim-diag" : ""}
                        >
                          {score.toFixed(3)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="sim-card">
            <h2>似ている順のペア</h2>
            <ul className="sim-list">
              {result.pairs.map((p) => (
                <li key={`${p.a}-${p.b}`}>
                  <span className="sim-score">{p.score.toFixed(3)}</span>
                  <span className="sim-pair">
                    {label(p.a)} と {label(p.b)}
                  </span>
                  <span className="sim-bar-wrap">
                    <span
                      className="sim-bar"
                      style={{ width: `${Math.max(0, p.score) * 100}%` }}
                    />
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="sim-card">
            <h2>生成されたベクトル（{result.dimensions}次元の先頭6個）</h2>
            <ul className="sim-vectors">
              {result.sentences.map((s, i) => (
                <li key={i}>
                  <div>
                    <strong>{label(i)}:</strong> {s}
                  </div>
                  <code>
                    [{result.previews[i].map((x) => x.toFixed(4)).join(", ")}, ...]
                  </code>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </main>
  );
}
