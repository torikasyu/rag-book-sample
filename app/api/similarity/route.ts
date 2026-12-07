// ベクトル類似度デモ用 API。
// 複数の文をベクトル化し、総当たりのコサイン類似度(と任意の質問文との類似度)を返す。

import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from "../../../lib/config";
import { embedText, embedTexts } from "../../../lib/embed";
import { dot } from "../../../lib/vector";

type RequestBody = {
  sentences?: unknown;
  query?: unknown;
};

export async function POST(req: Request) {
  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return Response.json({ error: "不正な JSON です。" }, { status: 400 });
  }

  const sentences = Array.isArray(body.sentences)
    ? body.sentences
        .map((s) => (typeof s === "string" ? s.trim() : ""))
        .filter((s) => s.length > 0)
    : [];

  if (sentences.length < 2) {
    return Response.json(
      { error: "比較する文を2つ以上入力してください。" },
      { status: 400 },
    );
  }
  if (sentences.length > 20) {
    return Response.json(
      { error: "一度に比較できる文は20件までです。" },
      { status: 400 },
    );
  }

  const query = typeof body.query === "string" ? body.query.trim() : "";

  try {
    const taskType = query ? "RETRIEVAL_DOCUMENT" : "SEMANTIC_SIMILARITY";
    const [vectors, queryVector] = await Promise.all([
      embedTexts(sentences, taskType),
      query ? embedText(query, "RETRIEVAL_QUERY") : Promise.resolve(null),
    ]);

    const matrix = vectors.map((a) => vectors.map((b) => dot(a, b)));

    const pairs: { a: number; b: number; score: number }[] = [];
    for (let a = 0; a < vectors.length; a++) {
      for (let b = a + 1; b < vectors.length; b++) {
        pairs.push({ a, b, score: matrix[a][b] });
      }
    }
    pairs.sort((x, y) => y.score - x.score);

    const queryHits = queryVector
      ? sentences
          .map((text, index) => ({
            index,
            text,
            score: dot(queryVector, vectors[index]),
          }))
          .sort((x, y) => y.score - x.score)
      : null;

    return Response.json({
      model: EMBEDDING_MODEL,
      dimensions: EMBEDDING_DIMENSIONS,
      taskType,
      sentences,
      previews: vectors.map((v) => v.slice(0, 6)),
      matrix,
      pairs,
      query: query || null,
      queryHits,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "埋め込みの計算に失敗しました。";
    return Response.json({ error: message }, { status: 500 });
  }
}
