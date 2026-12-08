import { AppError } from '../errors.js';
import { createLegacyApi } from './legacy.js';
import { createModernApi } from './modern.js';
import { StranglerLayer } from './strangler.js';

const VERSIONS = new Set(['v1', 'v2']);

export function createApi({ db, repository, logger = console.log }) {
  const legacy = createLegacyApi(db);
  const modern = createModernApi({ repository });

  const routes = [
    {
      method: 'GET',
      path: ['states'],
      legacy: legacy.listStates,
      modern: modern.listStates,
      progress: Number(process.env.STRANGLER_PROGRESS ?? 100),
    },
    {
      method: 'GET',
      path: ['states', ':id'],
      legacy: legacy.getState,
      modern: modern.getState,
      progress: 100,
    },
    {
      method: 'POST',
      path: ['states', 'transition'],
      legacy: legacy.transition,
      modern: modern.transition,
      progress: 100,
    },
  ];

  const strangler = new StranglerLayer();
  for (const route of routes) {
    strangler.add(route);
  }

  function match(method, segments) {
    for (const route of routes) {
      if (route.method !== method || route.path.length !== segments.length) continue;
      const params = {};
      const matched = route.path.every((part, index) => {
        if (part.startsWith(':')) {
          params[part.slice(1)] = decodeURIComponent(segments[index]);
          return true;
        }
        return part === segments[index];
      });
      if (matched) return { route, params };
    }
    return null;
  }

  async function handle(req, res, url, body) {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] !== 'api') {
      throw new AppError(404, 'NOT_FOUND', `Маршрут ${req.method} ${url.pathname} не найден`);
    }

    const version = VERSIONS.has(parts[1]) ? parts[1] : null;
    const segments = version ? parts.slice(2) : parts.slice(1);
    const found = match(req.method, segments);
    if (!found) {
      throw new AppError(404, 'NOT_FOUND', `Маршрут ${req.method} ${url.pathname} не найден`);
    }

    const key = `${req.method} /api/${found.route.path.join('/')}`;
    let chosen;
    if (version === 'v1') {
      chosen = { impl: 'legacy', reason: 'явно указана версия /api/v1', handler: found.route.legacy };
    } else if (version === 'v2') {
      chosen = { impl: 'modern', reason: 'явно указана версия /api/v2', handler: found.route.modern };
    } else {
      chosen = strangler.resolve(key, {
        impl: url.searchParams.get('impl'),
        clientKey: req.socket.remoteAddress ?? 'local',
      });
    }

    logger(`[strangler] ${req.method} ${url.pathname} → ${chosen.impl} (${chosen.reason})`);
    const data = await chosen.handler({ params: found.params, body });

    return {
      status: 200,
      body: data,
      headers: {
        'X-Strangler-Impl': chosen.impl,
        'X-Strangler-Reason': encodeURIComponent(chosen.reason),
        'X-API-Version': version ?? 'auto',
      },
    };
  }

  return { handle, strangler };
}
