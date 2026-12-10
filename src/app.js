// Request handling, kept free of process-level concerns so tests can run it without a database.
import http from 'node:http';

export function createApp({ basePath, env, version, db }) {
  const page = (visits) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>hello · ${env}</title>
<link rel="stylesheet" href="static/style.css"></head>
<body><main>
<h1>Hello from Serv-test <code>${env}</code></h1>
<p>LABSE delivery platform sample. Push to main, promote with a pull request.</p>
<p>Version <code>${version}</code></p>
<p>${visits === null ? 'No database configured.' : `This page was opened <strong>${visits}</strong> times in ${env}.`}</p>
<p><a href="healthz">healthz</a></p>
</main></body></html>`;

  const css = 'body{font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem}code{background:#eef;padding:0 .3em}';

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local');
    // The platform serves the app under BASE_PATH (/<project>). Without the trailing slash,
    // relative links would resolve against the parent path, so redirect to the canonical URL.
    if (url.pathname === basePath) {
      res.writeHead(308, { Location: `${basePath}/${url.search}` }).end();
      return;
    }
    if (!url.pathname.startsWith(`${basePath}/`)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found\n');
      return;
    }
    const path = url.pathname.slice(basePath.length);
    try {
      if (path === '/healthz') {
        const database = db ? await db.ping() : 'disabled';
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ status: 'ok', version, env, database }));
      } else if (path === '/') {
        const visits = db ? await db.countVisit() : null;
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(page(visits));
      } else if (path === '/static/style.css') {
        res.writeHead(200, { 'Content-Type': 'text/css' }).end(css);
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found\n');
      }
    } catch (err) {
      console.error(JSON.stringify({ level: 'error', msg: err.message, path }));
      res.writeHead(500, { 'Content-Type': 'text/plain' }).end('internal error\n');
    }
  });
}
