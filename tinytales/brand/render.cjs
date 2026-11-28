// Render the brand assets to PNG: node brand/render.cjs
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const root = path.resolve(__dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
  const srv = http.createServer((q, r) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(e ? '' : d); }));
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2560, height: 1440 } });
  await p.goto(`http://127.0.0.1:${srv.address().port}/brand/brand.html`);
  for (const [asset, file] of [['logo', 'logo-800.png'], ['watermark', 'watermark.png'], ['banner', 'banner-2560x1440.png'], ['thumb', 'thumb-singapore-1920.png'], ['thumb_dubai', 'thumb-dubai-1920.png']]) {
    await p.evaluate(a => window.draw(a), asset); await (await p.$('#c')).screenshot({ path: path.join(__dirname, file), omitBackground: true }); console.log(file);
  }
  await b.close(); srv.close();
})();
