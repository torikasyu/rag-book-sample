// 質問に意味が近いチャンクを探す。RAG の「検索」にあたる部分。

import type { DatabaseSync } from "node:sqlite";
import { type Chunk, selectAllChunks } from "./db";
import { embedText } from "./embed";
import { dot } from "./vector";

/** 検索結果の1件。チャンクに類似度を付けたもの。 */
export type SearchResult = Chunk & { score: number };

/**
 * 全チャンクに類似度を付け、高い順に並べて返す。
 * 索引は使わず、全件と1つずつ比べる(総当たり)。
 */
export async function rankChunks(
  db: DatabaseSync,
  query: string,
): Promise<SearchResult[]> {
  // 1. 質問をベクトルにする。検索する側なので、用途は RETRIEVAL_QUERY。
  const queryVector = await embedText(query, "RETRIEVAL_QUERY");
  return rankChunksByVector(db, queryVector);
}

/** ベクトルにし終えた質問で、全チャンクを順位付けする(Gemini は呼ばない)。 */
export function rankChunksByVector(
  db: DatabaseSync,
  queryVector: number[],
): SearchResult[] {
  // 2. 保存してある全チャンクを取り出す。
  const chunks = selectAllChunks(db);

  // 3. 質問のベクトルと各チャンクのベクトルの内積(= コサイン類似度)を計算する。
  const scored = chunks.map((chunk) => ({
    ...chunk,
    score: dot(queryVector, chunk.embedding),
  }));

  // 4. 類似度の高い順に並べる。
  return scored.sort((a, b) => b.score - a.score);
}

/** 類似度の高い順に、上位 k 件を返す。 */
export async function searchChunks(
  db: DatabaseSync,
  query: string,
  k = 5,
): Promise<SearchResult[]> {
  return (await rankChunks(db, query)).slice(0, k);
}
