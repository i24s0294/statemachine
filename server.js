import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { openDatabase } from './db/database.js';
import { createApi } from './src/api/router.js';
import { StateRepository } from './src/core/repository.js';
import { readJsonBody, sendJson, serveStatic } from './src/http.js';

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = fileURLToPath(new URL('./public', import.meta.url));

const db = await openDatabase();
const repository = new StateRepository(db);
const api = createApi({ db, repository });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);

  try {
    if (url.pathname.startsWith('/api/')) {
      const hasBody = ['POST', 'PUT', 'PATCH'].includes(req.method);
      const body = hasBody ? await readJsonBody(req) : null;
      const result = await api.handle(req, res, url, body);
      sendJson(res, result.status, result.body, result.headers);
      return;
    }
    serveStatic(req, res, url, PUBLIC_DIR);
  } catch (error) {
    const status = error.status ?? 500;
    if (status >= 500) console.error(error);
    sendJson(res, status, {
      error: error.code ?? 'INTERNAL_ERROR',
      message: error.message ?? 'Внутренняя ошибка сервера',
    });
  }
});

server.listen(PORT, () => {
  console.log(`Приложение: http://localhost:${PORT}`);
  console.log(`API:        http://localhost:${PORT}/api/states`);
  console.log(`Strangler:  /api/v1/states (legacy) · /api/v2/states (modern)`);
});
