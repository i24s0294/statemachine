import { AppError } from '../errors.js';

function bucketOf(value) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash % 100;
}

export class StranglerLayer {
  #routes = new Map();

  add({ method, path, legacy, modern, progress = 100 }) {
    this.#routes.set(`${method} /api/${path.join('/')}`, { legacy, modern, progress });
    return this;
  }

  isRegistered(key) {
    return this.#routes.has(key);
  }

  resolve(key, { impl = null, clientKey = 'local' } = {}) {
    const route = this.#routes.get(key);
    if (!route) {
      throw new AppError(501, 'NOT_IMPLEMENTED', `Для маршрута ${key} нет ни старой, ни новой реализации`);
    }

    if (impl === 'legacy' || impl === 'v1') {
      return { impl: 'legacy', reason: 'принудительно: ?impl=legacy', handler: route.legacy };
    }
    if (impl === 'modern' || impl === 'v2') {
      return { impl: 'modern', reason: 'принудительно: ?impl=v2', handler: route.modern };
    }

    const bucket = bucketOf(`${clientKey}:${key}`);
    if (bucket < route.progress) {
      return {
        impl: 'modern',
        reason: `новая реализация, доля трафика ${route.progress}%`,
        handler: route.modern,
      };
    }
    return {
      impl: 'legacy',
      reason: `старая реализация, доля трафика ${100 - route.progress}%`,
      handler: route.legacy,
    };
  }
}
