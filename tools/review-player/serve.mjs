// 確認用プレーヤーをローカルサーバーで開く（モノラルなどの音声切り替え用）。
// 動画のシークに必要な Range 要求に対応する。依存パッケージなし。
// 使い方: node tools/review-player/serve.mjs [ポート]  → リポジトリ直下を配信する
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, relative, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const port = Number(process.argv[2] || 8765);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.jpg': 'image/jpeg', '.png': 'image/png', '.css': 'text/css' };

createServer((req, res) => {
  let path;
  try {
    const url = new URL(req.url, 'http://localhost');
    path = resolve(root, '.' + decodeURIComponent(url.pathname));
  } catch { res.writeHead(400).end('bad request'); return; }
  const rel = relative(root, path);
  if (rel === '..' || rel.startsWith('../') || isAbsolute(rel) || rel.split('/').some(p => p.startsWith('.'))) {
    res.writeHead(403).end(); return;
  }
  let st;
  try { st = statSync(path); if (st.isDirectory()) { path = join(path, 'index.html'); st = statSync(path); } }
  catch { res.writeHead(404).end('not found'); return; }
  const type = types[extname(path).toLowerCase()] || 'application/octet-stream';
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range) {
    const start = range[1] ? Number(range[1]) : st.size - Number(range[2]);
    const end = range[1] && range[2] ? Math.min(Number(range[2]), st.size - 1) : st.size - 1;
    if ((!range[1] && !range[2]) || !Number.isSafeInteger(start) || start < 0 || start > end || start >= st.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }).end(); return;
    }
    res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1,
      'Content-Range': `bytes ${start}-${end}/${st.size}` });
    createReadStream(path, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': st.size });
    createReadStream(path).pipe(res);
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`http://127.0.0.1:${port}/tools/review-player/?c=../../docs/review/player/v29.js`);
});
