// slides/project/ のソースから、ブラウザで開くだけで再生できる slides/index.html を作る。
//
// 実行: npm run slides
// 開く: slides/index.html をブラウザで開く(ダブルクリックでよい)
//
// 追加のパッケージは使っていない。スライドを1つの HTML に並べ、
// 画面の大きさに合わせた拡大縮小と、キー操作だけを足している。

import { readFileSync, writeFileSync } from "node:fs";

const ROOT = "slides/project";
const OUT = "slides/index.html";

type Deck = {
  title: string;
  order: string[];
  faces: Record<string, { family: string; href?: string }>;
};

const deck: Deck = JSON.parse(readFileSync(`${ROOT}/deck.json`, "utf8"));
const deckCss = readFileSync(`${ROOT}/deck.css`, "utf8");
const slides = deck.order.map((id) => readFileSync(`${ROOT}/slides/${id}.html`, "utf8").trim());

// フォントは Google Fonts から読み込む。ネットにつながらないときは、PC のフォントで表示される。
const fontLinks = [...new Set(Object.values(deck.faces).map((f) => f.href).filter(Boolean))]
  .map((href) => `<link rel="stylesheet" href="${href}">`)
  .join("\n");

// スライドの土台。1枚は 1920×1080 で、画面に合わせて全体を拡大縮小する。
const baseCss = `
* { margin: 0; }
html, body { height: 100%; overflow: hidden; background: #0B1220; }
body { font: 32px/1.2 sans-serif; }
#stage { position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px; transform-origin: center; }
#stage > section { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; box-sizing: border-box; overflow: hidden; visibility: hidden; }
#stage > section.active { visibility: visible; }
aside { display: none; }
h1 { font-size: 96px; font-weight: 600; }
h2 { font-size: 64px; font-weight: 600; }
h3 { font-size: 44px; font-weight: 600; }
p, li, h1, h2, h3, td, th { overflow-wrap: break-word; }
table { width: 100%; border-collapse: separate; border-spacing: 0; border: solid #0003; border-width: 2px 0 0 2px; }
th, td { padding: .35em .6em; text-align: left; border: solid #0003; border-width: 0 2px 2px 0; }
x-shape { display: block; flex: none; }
x-shape[kind="arrow-right"] { clip-path: polygon(0 30%, 60% 30%, 60% 0, 100% 50%, 60% 100%, 60% 70%, 0 70%); }
#notes { position: fixed; left: 0; right: 0; bottom: 0; max-height: 40%; overflow: auto; padding: 16px 24px; background: #000C; color: #fff; font: 18px/1.7 sans-serif; display: none; }
#notes.show { display: block; }
#help { position: fixed; right: 12px; top: 8px; color: #fff8; font: 12px/1.4 sans-serif; }
@media print { #help, #notes { display: none; } }
`;

const script = `
const sections = [...document.querySelectorAll('#stage > section')];
const stage = document.getElementById('stage');
const notes = document.getElementById('notes');
let index = 0;

function fit() {
  const scale = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
}

function show(n) {
  index = Math.max(0, Math.min(sections.length - 1, n));
  sections.forEach((s, i) => s.classList.toggle('active', i === index));
  const aside = sections[index].querySelector('aside');
  notes.textContent = (index + 1) + ' / ' + sections.length + '  ' + (aside ? aside.textContent : '');
  history.replaceState(null, '', '#' + (index + 1));
}

addEventListener('resize', fit);
addEventListener('keydown', (e) => {
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) show(index + 1);
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) show(index - 1);
  else if (e.key === 'Home') show(0);
  else if (e.key === 'End') show(sections.length - 1);
  else if (e.key === 'n' || e.key === 'N') notes.classList.toggle('show');
  else if (e.key === 'f' || e.key === 'F') {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  } else return;
  e.preventDefault();
});
stage.addEventListener('click', (e) => show(index + (e.clientX < innerWidth / 3 ? -1 : 1)));

fit();
show((parseInt(location.hash.slice(1), 10) || 1) - 1);
setTimeout(() => document.getElementById('help').remove(), 6000);
`;

const html = `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${deck.title}</title>
${fontLinks}
<style>${baseCss}</style>
<style>${deckCss}</style>
</head>
<body>
<div id="stage">
${slides.join("\n")}
</div>
<div id="notes"></div>
<div id="help">← → で移動 ・ N で発表者メモ ・ F で全画面</div>
<script>${script}</script>
</body>
</html>
`;

writeFileSync(OUT, html);
console.log(`${OUT} を作成しました(${slides.length}枚)`);
