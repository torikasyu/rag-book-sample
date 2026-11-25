// 検索したチャンクと質問から、LLM に渡す文章(プロンプト)を組み立てる。
// RAG の「検索結果を LLM に読ませる」部分は、このファイルがすべて。

import type { SearchResult } from "./search";

/**
 * LLM への指示。毎回同じ内容で、質問より前に渡す。
 * ここを書き換えると、回答の方針(出典の付け方、分からないときの答え方)が変わる。
 */
export const SYSTEM_PROMPT = `あなたは建築工事の仕様書について質問に答えるアシスタントです。
次のルールを守ってください。

- 「資料」に書かれている内容だけを根拠にして答える。
- 資料に書かれていないことは、推測で補わず、「資料には記載がありません。」とだけ答える。
- 根拠にした資料の番号を、文末に [1] のように付ける。
- 数値や条件は、資料の表記のまま引用する。
- 簡潔に、日本語で答える。
- 太字や箇条書きの記号(** や - など)は使わず、普通の文章で答える。`;

/** 検索結果を、番号と出典の付いた「資料」の文章にする。 */
export function formatSources(results: SearchResult[]): string {
  return results
    .map((r, i) => `[${i + 1}] 出典: ${r.path} ${r.location}\n${r.text}`)
    .join("\n\n---\n\n");
}

/** 質問と検索結果から、LLM に渡すプロンプトを組み立てる。 */
export function buildPrompt(question: string, results: SearchResult[]): string {
  return `# 資料

${formatSources(results)}

# 質問

${question}`;
}
