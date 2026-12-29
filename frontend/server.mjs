import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const backend = process.env.BACKEND_URL;
const port = Number(process.env.PORT || 8080);
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

const server = createServer(async (request, response) => {
  try {
    const requestUrl = new URL(request.url || '/', 'http://localhost');
    if (requestUrl.pathname === '/health') {
      response.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      response.end('{"estado":"ok","aplicacion":"frontend"}');
      return;
    }

    if (/^\/api(?:\/|$)/.test(requestUrl.pathname)) {
      if (!backend) {
        response.writeHead(503, { 'content-type': 'application/json; charset=utf-8' });
        response.end('{"error":"Backend no configurado"}');
        return;
      }
      const headers = { ...request.headers };
      delete headers.host;
      delete headers.connection;
      const hasBody = !['GET', 'HEAD'].includes(request.method || 'GET');
      const chunks = [];
      if (hasBody) {
        for await (const chunk of request) chunks.push(chunk);
      }
      const upstream = await fetch(new URL(requestUrl.pathname + requestUrl.search, backend), {
        method: request.method,
        headers,
        body: hasBody ? Buffer.concat(chunks) : undefined,
      });
      const forwardedHeaders = {};
      for (const name of ['content-type', 'cache-control', 'location']) {
        const value = upstream.headers.get(name);
        if (value) forwardedHeaders[name] = value;
      }
      response.writeHead(upstream.status, forwardedHeaders);
      response.end(request.method === 'HEAD' ? undefined : Buffer.from(await upstream.arrayBuffer()));
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(requestUrl.pathname);
    } catch {
      response.writeHead(400);
      response.end('Solicitud inválida');
      return;
    }
    const file = path.resolve(root, `.${pathname}`);
    const safeFile = file.startsWith(`${root}${path.sep}`) || file === path.join(root, 'index.html');
    let body;
    let servingPath = file;
    if (safeFile) {
      try {
        body = await readFile(file);
      } catch {
        servingPath = path.join(root, 'index.html');
      }
    } else {
      servingPath = path.join(root, 'index.html');
    }
    body ??= await readFile(servingPath);
    response.writeHead(200, {
      'content-type': contentTypes[path.extname(servingPath)] || 'application/octet-stream',
      'cache-control': servingPath.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error('Error al atender la solicitud:', error);
    response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Error interno del servidor');
  }
});

server.listen(port, '0.0.0.0');
