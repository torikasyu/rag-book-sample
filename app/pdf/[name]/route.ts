// data/ フォルダの PDF を、ブラウザで開けるように返す。
// 検索結果の「出典」から、PDF の該当ページへ飛ぶために使う。
//
//   /pdf/kokyo-kenchiku-hyojun-shiyosho-r7.pdf#page=60
//
// `#page=60` の部分はブラウザの PDF 表示機能が解釈し、60ページ目を開く。

import { readFile } from "node:fs/promises";
import path from "node:path";

const DATA_DIR = path.resolve("data");

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;

  // data/ の直下にある PDF だけを返す。フォルダをさかのぼる指定は受け付けない。
  if (name !== path.basename(name) || !name.toLowerCase().endsWith(".pdf")) {
    return new Response("PDF のファイル名を指定してください", { status: 400 });
  }

  try {
    const file = await readFile(path.join(DATA_DIR, name));
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${encodeURIComponent(name)}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new Response("PDF が見つかりません", { status: 404 });
  }
}
