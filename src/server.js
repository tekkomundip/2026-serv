import { createApp } from './app.js';
import { connect } from './db.js';

// Contract with the platform (see README): PORT, BASE_PATH, APP_ENV, APP_VERSION, DATABASE_URL.
const port = Number(process.env.PORT ?? 8080);
const basePath = (process.env.BASE_PATH ?? '').replace(/\/+$/, '');
const env = process.env.APP_ENV ?? 'local';
const version = process.env.APP_VERSION ?? 'dev';

const db = process.env.DATABASE_URL ? await connect(process.env.DATABASE_URL) : null;
const server = createApp({ basePath, env, version, db });

server.listen(port, () => {
  console.log(JSON.stringify({ level: 'info', msg: 'listening', port, basePath, env, version }));
});

// Kubernetes sends SIGTERM before stopping a pod: finish in-flight requests, then exit.
process.on('SIGTERM', () => {
  server.close(async () => {
    await db?.close();
    process.exit(0);
  });
});
