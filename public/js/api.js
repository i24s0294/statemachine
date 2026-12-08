const BASES = {
  auto: '/api',
  modern: '/api/v2',
  legacy: '/api/v1',
};

export class ApiClient {
  #base;
  #onLog;

  constructor({ mode = 'auto', onLog = () => {} } = {}) {
    this.mode = mode;
    this.#base = BASES[mode] ?? BASES.auto;
    this.#onLog = onLog;
  }

  get base() {
    return this.#base;
  }

  async #request(method, path, body) {
    const startedAt = performance.now();
    const response = await fetch(this.#base + path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const payload = await response.json().catch(() => null);

    this.#onLog({
      method,
      path: this.#base + path,
      status: response.status,
      ok: response.ok,
      impl: response.headers.get('X-Strangler-Impl') ?? '—',
      reason: decodeURIComponent(response.headers.get('X-Strangler-Reason') ?? ''),
      ms: Math.round(performance.now() - startedAt),
    });

    if (!response.ok) {
      const error = new Error(payload?.message ?? `HTTP ${response.status}`);
      error.code = payload?.error ?? 'HTTP_ERROR';
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  listStates() {
    return this.#request('GET', '/states');
  }

  getState(stateId) {
    return this.#request('GET', `/states/${stateId}`);
  }

  transition(currentState, transition) {
    return this.#request('POST', '/states/transition', { currentState, transition });
  }
}
