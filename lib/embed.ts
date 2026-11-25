// 文章をベクトルに変換する(埋め込み)。以降のステップはすべてこの関数を通す。

import { google } from "@ai-sdk/google";
import { embed, embedMany } from "ai";
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from "./config";
import { normalize } from "./vector";

/**
 * 埋め込みの用途。Gemini は用途を伝えると、それに合ったベクトルを返す。
 * - SEMANTIC_SIMILARITY: 文と文の意味の近さを比べる(ステップ1)
 * - RETRIEVAL_DOCUMENT : 検索される側の文書(ステップ2以降の取り込み)
 * - RETRIEVAL_QUERY    : 検索する側の質問(ステップ3以降の検索)
 */
export type TaskType =
  | "SEMANTIC_SIMILARITY"
  | "RETRIEVAL_DOCUMENT"
  | "RETRIEVAL_QUERY";

const model = google.embedding(EMBEDDING_MODEL);

function options(taskType: TaskType) {
  return {
    google: { outputDimensionality: EMBEDDING_DIMENSIONS, taskType },
  };
}

/** 1つの文章をベクトルにする。Gemini が返したままの値(正規化前)を返す。 */
export async function embedRaw(
  text: string,
  taskType: TaskType,
): Promise<number[]> {
  const result = await embed({
    model,
    value: text,
    providerOptions: options(taskType),
  });
  return result.embedding;
}

/** 1つの文章を、長さ1にそろえたベクトルにする。通常はこちらを使う。 */
export async function embedText(
  text: string,
  taskType: TaskType,
): Promise<number[]> {
  return normalize(await embedRaw(text, taskType));
}

/** 複数の文章をまとめて、長さ1にそろえたベクトルにする。 */
export async function embedTexts(
  texts: string[],
  taskType: TaskType,
): Promise<number[][]> {
  const result = await embedMany({
    model,
    values: texts,
    providerOptions: options(taskType),
  });
  return result.embeddings.map(normalize);
}
