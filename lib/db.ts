// チャンクを保存する SQLite のDB。Node.js に標準で入っている node:sqlite を使う。
// 「ベクトルDB」に相当する部分は、このファイルの1テーブルだけ。

import { DatabaseSync } from "node:sqlite";

export const DB_PATH = "rag.db";

/** DBから取り出した1行。 */
export type Chunk = {
  id: number;
  path: string; // 元のファイル
  location: string; // ファイル内の位置(ページ番号など)
  text: string; // チャンクの文章。検索でヒットしたら、これをLLMに渡す
  embedding: number[]; // 文章のベクトル
};

/** 保存するときに渡す内容(id はDBが自動で振る)。 */
export type NewChunk = Omit<Chunk, "id">;

/** DBを開く。テーブルが無ければ作る。 */
export function openDb(): DatabaseSync {
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS chunks (
      id       INTEGER PRIMARY KEY,
      path     TEXT NOT NULL,
      location TEXT NOT NULL,
      text     TEXT NOT NULL,
      emb      BLOB NOT NULL
    )
  `);
  return db;
}

/**
 * ベクトルを保存用のバイト列にする。
 * 数値1個を4バイト(32ビット浮動小数点)で並べるので、768次元なら 768 × 4 = 3072 バイト。
 */
export function toBlob(vector: number[]): Uint8Array {
  return new Uint8Array(new Float32Array(vector).buffer);
}

/** 保存したバイト列をベクトルに戻す。 */
export function fromBlob(blob: Uint8Array): number[] {
  const copy = Uint8Array.from(blob);
  return Array.from(new Float32Array(copy.buffer));
}

/** チャンクをまとめて保存する。 */
export function insertChunks(db: DatabaseSync, chunks: NewChunk[]): void {
  const insert = db.prepare(
    "INSERT INTO chunks (path, location, text, emb) VALUES (?, ?, ?, ?)",
  );
  db.exec("BEGIN");
  for (const c of chunks) {
    insert.run(c.path, c.location, c.text, toBlob(c.embedding));
  }
  db.exec("COMMIT");
}

/** 全チャンクを取り出す。 */
export function selectAllChunks(db: DatabaseSync): Chunk[] {
  const rows = db
    .prepare("SELECT id, path, location, text, emb FROM chunks ORDER BY id")
    .all() as {
    id: number;
    path: string;
    location: string;
    text: string;
    emb: Uint8Array;
  }[];
  return rows.map((r) => ({
    id: r.id,
    path: r.path,
    location: r.location,
    text: r.text,
    embedding: fromBlob(r.emb),
  }));
}

/** 全チャンクを消す。 */
export function deleteAllChunks(db: DatabaseSync): void {
  db.exec("DELETE FROM chunks");
}
