// ステップ1: 文章をベクトルにして、文どうしの「意味の近さ」を数値で比べる。
// 実行: npm run step1
// 自分の文で試す: npm run step1 -- "比べたい文1" "比べたい文2" "比べたい文3"

import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL } from "../lib/config";
import { embedRaw, embedTexts } from "../lib/embed";
import { dot, norm, normalize } from "../lib/vector";

const defaultSentences = [
  "コンクリートを打ち込んだ後は、湿潤状態を保って養生する。",
  "打設後のコンクリートは、乾燥しないよう水分を与え続ける。",
  "鉄筋の継手は、重ね継手又はガス圧接とする。",
  "今日の昼食はカレーライスにした。",
];

const args = process.argv.slice(2);
const sentences = args.length >= 2 ? args : defaultSentences;

// ---- 1. 1つの文をベクトルにして、中身をのぞく ----

const raw = await embedRaw(sentences[0], "SEMANTIC_SIMILARITY");
const unit = normalize(raw);
const preview = (v: number[]) =>
  v.slice(0, 6).map((x) => x.toFixed(4)).join(", ");

console.log("■ 1つの文をベクトルにする");
console.log("モデル        :", EMBEDDING_MODEL);
console.log("文            :", sentences[0]);
console.log("次元数        :", raw.length, `(設定値 ${EMBEDDING_DIMENSIONS})`);
console.log("先頭の6個     :", `[${preview(raw)}, ...]`);
console.log("長さ(正規化前):", norm(raw).toFixed(4));
console.log("長さ(正規化後):", norm(unit).toFixed(4));

// ---- 2. 複数の文をベクトルにして、総当たりで類似度を出す ----

const vectors = await embedTexts(sentences, "SEMANTIC_SIMILARITY");
const label = (i: number) => String.fromCharCode(65 + i); // A, B, C, ...

console.log("\n■ 文どうしの類似度(1に近いほど意味が近い)");
sentences.forEach((s, i) => console.log(`${label(i)}: ${s}`));

console.log("\n     " + sentences.map((_, i) => label(i).padStart(6)).join(""));
vectors.forEach((a, i) => {
  // 正規化済みなので、内積がそのままコサイン類似度になる。
  const row = vectors.map((b) => dot(a, b).toFixed(3).padStart(6)).join("");
  console.log(`${label(i).padStart(4)} ${row}`);
});

// ---- 3. 類似度の高い順に並べる ----

const pairs: { a: number; b: number; score: number }[] = [];
for (let a = 0; a < vectors.length; a++) {
  for (let b = a + 1; b < vectors.length; b++) {
    pairs.push({ a, b, score: dot(vectors[a], vectors[b]) });
  }
}
pairs.sort((x, y) => y.score - x.score);

console.log("\n■ 似ている順");
for (const p of pairs) {
  console.log(`${p.score.toFixed(3)}  ${label(p.a)} と ${label(p.b)}`);
}
