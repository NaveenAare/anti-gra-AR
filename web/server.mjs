import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const previewRoot = path.join(__dirname, 'preview');
const certsDir = path.join(__dirname, 'certs');
const httpPort = Number(process.env.PORT || 4173);
const httpsPort = Number(process.env.HTTPS_PORT || 4174);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function handleRequest(req, res) {
  const urlPath = (req.url || '/').split('?')[0];
  const relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const fullPath = path.resolve(previewRoot, relPath);

  if (!fullPath.startsWith(previewRoot) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const ext = path.extname(fullPath);
  res.writeHead(200, {
    'Content-Type': mimeTypes[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(fullPath).pipe(res);
}

const httpServer = http.createServer(handleRequest);
httpServer.listen(httpPort, '0.0.0.0', () => {
  console.log(`Anti-Gra AR Gun HTTP running at:`);
  console.log(`  - Local:   http://localhost:${httpPort}`);
  console.log(`  - Mobile:  http://192.168.1.9:${httpPort}`);
});

const keyPath = path.join(certsDir, 'key.pem');
const certPath = path.join(certsDir, 'cert.pem');

if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
  const httpsOptions = {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath),
  };
  const httpsServer = https.createServer(httpsOptions, handleRequest);
  httpsServer.listen(httpsPort, '0.0.0.0', () => {
    console.log(`Anti-Gra AR Gun HTTPS (for Mobile Camera & Gyro permissions) running at:`);
    console.log(`  - Local:   https://localhost:${httpsPort}`);
    console.log(`  - Mobile:  https://192.168.1.9:${httpsPort}`);
  });
}
