const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const [impl, portText] = process.argv.slice(2);
assert(['classic', 'sqlite'].includes(impl));
const port = Number(portText);
assert.equal(port, impl === 'classic' ? 4315 : 4316);
const root = path.resolve(`.tmp/phase19b/restored/e2e-dist-${impl}/browser`);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.map': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    let file = path.resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) {
      response.writeHead(403); response.end(); return;
    }
    try { if (!(await fs.stat(file)).isFile()) file = path.join(root, 'index.html'); }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      if (path.extname(pathname)) { response.writeHead(404); response.end(); return; }
      file = path.join(root, 'index.html');
    }
    const bytes = await fs.readFile(file);
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store' });
    response.end(bytes);
  } catch (error) {
    console.error(error); response.writeHead(500); response.end();
  }
});
server.on('error', (error) => { console.error(error); process.exitCode = 1; });
fs.access(path.join(root, 'index.html')).then(() => {
  server.listen(port, '127.0.0.1', () => console.log(`E2E_COMPILED_READY ${impl} ${port}`));
}).catch((error) => { console.error(error); process.exitCode = 1; });
