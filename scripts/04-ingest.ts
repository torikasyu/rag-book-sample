// ステップ4: PDF を読み、チャンクに分け、ベクトルにして SQLite に保存する。
//
// 実行例:
//   npm run step4 -- --show=20             20ページ目の抽出テキストを表示するだけ(APIは使わない)
//   npm run step4 -- --pages=48-80 --dry   分割の結果だけ確認する(APIは使わない)
//   npm run step4 -- --pages=48-80         48〜80ページを取り込む
//   npm run step4                          全ページを取り込む
//   npm run step4 -- --size=300 --overlap=50   チャンクの大きさを変えて取り込む

import { basename } from "node:path";
import { DEFAULT_CHUNK_OPTIONS, splitIntoChunks } from "../lib/chunk";
import { deleteAllChunks, insertChunks, openDb, type NewChunk } from "../lib/db";
import { embedTexts } from "../lib/embed";
import { extractPages } from "../lib/pdf";

const PDF_PATH = "data/kokyo-kenchiku-hyojun-shiyosho-r7.pdf";
const BATCH_SIZE = 20; // 一度にベクトル化するチャンク数

// 1分あたりに送るチャンク数の上限。Gemini の無料枠は、埋め込みが「1分あたり100件、
// 1日あたり1000件」まで(チャンク1件が1件と数えられる)。1分あたりの上限を超えないように、
// 送るたびに待ち時間を入れる。制限の緩い契約なら、.env.local に
// EMBED_PER_MINUTE=0 と書くと待たずに送る。
const PER_MINUTE = Number(process.env.EMBED_PER_MINUTE ?? 80);

// ---- 引数を読む ----

const args = process.argv.slice(2);
const option = (name: string) =>
  args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];

const size = Number(option("size") ?? DEFAULT_CHUNK_OPTIONS.size);
const overlap = Number(option("overlap") ?? DEFAULT_CHUNK_OPTIONS.overlap);
const dryRun = args.includes("--dry");
const showPage = option("show") ? Number(option("show")) : undefined;
const [fromPage, toPage] = (option("pages") ?? "").split("-").map(Number);

// ---- 1. PDF からテキストを取り出す ----

const allPages = await extractPages(PDF_PATH);
console.log(`■ テキスト抽出: ${PDF_PATH}(全${allPages.length}ページ)`);

if (showPage !== undefined) {
  const page = allPages[showPage - 1];
  console.log(`\n----- ${showPage}ページ目(取り出したまま、${page.raw.length}文字) -----`);
  console.log(page.raw);
  process.exit(0);
}

const pages = allPages.filter(
  (p) => (!fromPage || p.page >= fromPage) && (!toPage || p.page <= toPage),
);
console.log(`対象: ${pages[0].page}〜${pages.at(-1)!.page}ページ(${pages.length}ページ)`);

// ---- 2. チャンクに分ける ----

// ページごとに分割する。チャンクがページをまたがないので、出典のページ番号が1つに決まる。
const chunks: Omit<NewChunk, "embedding">[] = [];
for (const page of pages) {
  const pieces = await splitIntoChunks(page.text, { size, overlap });
  for (const text of pieces) {
    chunks.push({ path: basename(PDF_PATH), location: `p.${page.page}`, text });
  }
}

const lengths = chunks.map((c) => c.text.length);
const average = Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length);
console.log(`\n■ チャンク分割: 最大${size}文字、重なり${overlap}文字`);
console.log(`チャンク数: ${chunks.length}件`);
console.log(`文字数    : 平均${average}、最小${Math.min(...lengths)}、最大${Math.max(...lengths)}`);

console.log("\n----- 最初のチャンク -----");
console.log(`[${chunks[0].location}] ${chunks[0].text}`);
console.log("----- 2番目のチャンク(先頭120文字) -----");
console.log(`[${chunks[1].location}] ${chunks[1].text.slice(0, 120)}…`);

if (dryRun) {
  console.log("\n--dry が指定されているので、ここで終了します(保存していません)。");
  process.exit(0);
}

// ---- 3. ベクトルにする ----

console.log(`\n■ ベクトル化: ${BATCH_SIZE}件ずつ Gemini に送る`);
if (PER_MINUTE > 0) {
  const minutes = Math.ceil(chunks.length / PER_MINUTE);
  console.log(`1分あたり${PER_MINUTE}件に抑えて送るので、約${minutes}分かかります`);
}
const started = Date.now();
const embeddings: number[][] = [];

for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
  const batch = chunks.slice(i, i + BATCH_SIZE).map((c) => c.text);
  embeddings.push(...(await embedWithRetry(batch)));
  const done = Math.min(i + BATCH_SIZE, chunks.length);
  console.log(`  ${done} / ${chunks.length}`);

  // 送った件数に応じて待つ。最後の1回のあとは待たない。
  if (PER_MINUTE > 0 && done < chunks.length) {
    await sleep((batch.length / PER_MINUTE) * 60_000);
  }
}
console.log(`完了(${((Date.now() - started) / 1000).toFixed(1)}秒)`);

// ---- 4. 保存する ----

const db = openDb();
deleteAllChunks(db); // 以前の内容(手書きサンプルや前回の取り込み)は消して入れ直す
insertChunks(
  db,
  chunks.map((c, i) => ({ ...c, embedding: embeddings[i] })),
);
console.log(`\n■ 保存: ${chunks.length}件を rag.db に保存しました`);
console.log('検索して確かめる: npm run step3 -- "コンクリートの養生期間"');

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * ベクトル化する。1分あたりの制限や混雑に当たったら、1分待ってやり直す。
 * 1日あたりの制限に当たった場合は、待っても通らないので、すぐに終了する。
 */
async function embedWithRetry(texts: string[]): Promise<number[][]> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await embedTexts(texts, "RETRIEVAL_DOCUMENT");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const daily = message.includes("per day");
      if (daily || attempt >= 5) {
        console.error("\nベクトル化に失敗しました。DBは変更していません。");
        if (daily) console.error("原因: 無料枠の1日あたりの上限(1000件)に達しました。");
        console.error(message.slice(0, 600));
        process.exit(1);
      }
      console.log(`  制限または混雑のため60秒待ちます(${attempt}回目)`);
      await sleep(60_000);
    }
  }
}
