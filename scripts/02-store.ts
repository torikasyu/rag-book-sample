// ステップ2: 文章とベクトルを SQLite に保存し、SELECT して中身を見る。
// 実行: npm run step2

import { statSync } from "node:fs";
import {
  DB_PATH,
  deleteAllChunks,
  insertChunks,
  openDb,
  selectAllChunks,
} from "../lib/db";
import { embedTexts } from "../lib/embed";
import { norm } from "../lib/vector";

// 練習用に手で書いた文。標準仕様書の本文ではない(本物の取り込みはステップ4)。
const SAMPLE_PATH = "手書きサンプル";
const samples = [
  "コンクリートを打ち込んだ後は、散水やシートで覆い、湿潤状態を保って養生する。",
  "鉄筋の継手は、重ね継手、ガス圧接継手又は機械式継手とする。",
  "屋上の防水は、アスファルト防水の上に保護コンクリートを打設する。",
  "外壁のタイルは、張付け後に打診して浮きがないことを確認する。",
  "塗装は、下塗り、中塗り及び上塗りの順に行い、各工程で乾燥時間を確保する。",
  "根切りの底は、地盤を乱さないように平らに仕上げる。",
  "足場は、作業に必要な強度を有し、墜落防止の手すりを設ける。",
  "ガラスのはめ込みは、シーリング材を用いて水密性を確保する。",
];

const db = openDb();

// ---- 1. 保存する ----

// 何度実行しても同じ結果になるように、最初に空にする。
deleteAllChunks(db);

// 登録する文書なので、用途は RETRIEVAL_DOCUMENT を指定する。
const embeddings = await embedTexts(samples, "RETRIEVAL_DOCUMENT");

insertChunks(
  db,
  samples.map((text, i) => ({
    path: SAMPLE_PATH,
    location: `${i + 1}文目`,
    text,
    embedding: embeddings[i],
  })),
);
console.log(`■ ${samples.length}件を保存しました → ${DB_PATH}`);

// ---- 2. SELECT して中身を見る ----

const chunks = selectAllChunks(db);

console.log("\n■ SELECT id, path, location, text, emb FROM chunks");
for (const c of chunks) {
  const head = c.embedding.slice(0, 3).map((x) => x.toFixed(4)).join(", ");
  console.log(`id=${c.id}  path=${c.path}  location=${c.location}`);
  console.log(`  text: ${c.text}`);
  console.log(`  emb : [${head}, ...] (${c.embedding.length}次元)`);
}

// ---- 3. 保存サイズを確かめる ----

const first = chunks[0];
const blobBytes = first.embedding.length * 4;
const fileBytes = statSync(DB_PATH).size;

console.log("\n■ サイズ");
console.log(`ベクトル1個   : ${first.embedding.length}次元 × 4バイト = ${blobBytes}バイト`);
console.log(`DBファイル全体: ${fileBytes}バイト(${chunks.length}件)`);
console.log(`取り出したベクトルの長さ: ${norm(first.embedding).toFixed(4)}(正規化済みなので1)`);
