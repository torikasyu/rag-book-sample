# 発表スライドのソース

発表スライド「RAGのしくみ - Naive RAGを実装して理解する」のソース。2026-11-26 時点で公開先から取得したもの。

- 再生用(GitHub Pages): https://torikasyu.github.io/rag-book-sample/slides/ (誰でも開ける)
- 正本: https://claude.ai/artifact/Xh5yURLhJegJPLtBDGfNnG (非公開。閲覧には共有が必要)
- 画面で編集した内容は正本にだけ保存される。このフォルダには自動では反映されない。

## GitHub Pages への反映

GitHub Pages は main ブランチのルートをそのまま公開している。再生されるのは `slides/index.html`。

1. `project/` 以下を編集する。
2. `npm run slides` で `slides/index.html` を作り直す。
3. コミットして main に push する。数分で Pages に反映される。

## ファイル

| ファイル | 内容 |
|---|---|
| `index.html` | 再生用の HTML。`npm run slides` で生成する。直接は編集しない |
| `project/deck.json` | スライドの並び順、セクション、フォント |
| `project/deck.css` | 全スライド共通の見た目 |
| `project/slides/<id>.html` | スライド1枚ごとの中身。末尾の `<aside>` が発表者メモ |
