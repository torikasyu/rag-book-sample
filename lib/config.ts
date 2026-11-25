// 使うモデルをここ1か所で決める。モデル名を変えるときはこのファイルだけ直す。

// 回答を生成するモデル。"latest" は Google 側で最新の Flash-Lite 系に切り替わる別名。
// 混雑で応答しないときは、.env.local に CHAT_MODEL=別のモデル名 と書けば切り替えられる。
// 例: gemini-3.5-flash、gemini-flash-latest
export const CHAT_MODEL = process.env.CHAT_MODEL ?? "gemini-flash-lite-latest";

// 文章をベクトルに変換するモデル(ステップ1から使う)。
export const EMBEDDING_MODEL = "gemini-embedding-001";

// ベクトルの次元数。取り込みと検索で必ず同じ値を使う。
export const EMBEDDING_DIMENSIONS = 768;
