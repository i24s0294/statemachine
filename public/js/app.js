import { ApiClient } from './api.js';
import { FrontendStateMachine } from './state-machine.js';

const elements = {
  mode: document.getElementById('mode'),
  implBadge: document.getElementById('impl-badge'),
  reload: document.getElementById('reload'),
  errorBar: document.getElementById('error-bar'),
  states: document.getElementById('states'),
  statesHint: document.getElementById('states-hint'),
  currentId: document.getElementById('current-id'),
  currentName: document.getElementById('current-name'),
  currentMessage: document.getElementById('current-message'),
  versionHint: document.getElementById('version-hint'),
  transitions: document.getElementById('transitions'),
  transitionsEmpty: document.getElementById('transitions-empty'),
  history: document.getElementById('history'),
  historyCount: document.getElementById('history-count'),
  historyEmpty: document.getElementById('history-empty'),
  log: document.getElementById('log'),
  schema: document.getElementById('schema'),
  toggleJson: document.getElementById('toggle-json'),
};

const session = {
  schema: null,
  machine: null,
  history: [],
  log: [],
  counter: 0,
  lastImpl: null,
};

let api = new ApiClient({ mode: 'auto', onLog: pushLog });

function time() {
  return new Date().toLocaleTimeString('ru-RU', { hour12: false });
}

function pushLog(entry) {
  session.lastImpl = entry.impl;
  session.log.unshift({ ...entry, at: time() });
  session.log = session.log.slice(0, 30);
  renderLog();
  renderImplBadge();
}

function renderLog() {
  const fragment = document.createDocumentFragment();
  for (const entry of session.log) {
    const line = document.createElement('div');
    const at = document.createElement('span');
    at.className = 'dim';
    at.textContent = `${entry.at}  `;
    const status = document.createElement('span');
    status.className = entry.ok ? 'ok' : 'fail';
    status.textContent = `${entry.ok ? '✓' : '✕'} ${entry.method} ${entry.path} · ${entry.status} · ${entry.impl} · ${entry.ms} мс`;
    line.append(at, status);
    if (entry.reason) line.title = entry.reason;
    fragment.append(line);
  }
  elements.log.replaceChildren(fragment);
}

function renderImplBadge() {
  const impl = session.lastImpl;
  elements.implBadge.textContent = impl ? `ответил: ${impl}` : '—';
  elements.implBadge.classList.toggle('legacy', impl === 'legacy');
}

function showError(message) {
  elements.errorBar.textContent = message;
  elements.errorBar.hidden = false;
}

function clearError() {
  elements.errorBar.hidden = true;
  elements.errorBar.textContent = '';
}

function createStateItem(state, isCurrent) {
  const item = document.createElement('li');
  item.className = 'state';
  if (isCurrent) item.classList.add('active');

  const code = document.createElement('span');
  code.className = 'state-code';
  code.textContent = String(state.id);

  const body = document.createElement('div');
  const name = document.createElement('div');
  name.className = 'state-name';
  name.textContent = state.name;
  const message = document.createElement('p');
  message.className = 'state-message';
  message.textContent = state.message;
  body.append(name, message);

  const transitions = document.createElement('span');
  transitions.className = 'state-transitions';
  transitions.textContent = `${state.transitions.length} →`;

  item.append(code, body, transitions);

  if (isCurrent) {
    const pill = document.createElement('span');
    pill.className = 'state-pill';
    pill.textContent = 'текущее';
    item.append(pill);
  }
  return item;
}

function renderStates() {
  const machine = session.machine;
  const fragment = document.createDocumentFragment();
  for (const state of session.schema.states) {
    fragment.append(createStateItem(state, state.id === machine.stateId));
  }
  elements.states.replaceChildren(fragment);
  elements.statesHint.textContent = `${session.schema.states.length} шт. · из БД`;
}

function renderCurrent() {
  const current = session.machine.current;
  elements.currentId.textContent = current ? String(current.id) : '—';
  elements.currentName.textContent = current?.name ?? '—';
  elements.currentMessage.textContent = current?.message ?? '';
  elements.versionHint.textContent = `v${session.schema.version ?? '?'} · ${api.mode}`;
}

function renderTransitions() {
  const machine = session.machine;
  const fragment = document.createDocumentFragment();

  for (const transition of machine.transitions) {
    const target = machine.targetOf(transition);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'transition';
    button.dataset.transition = String(transition.id);

    const message = document.createElement('span');
    message.className = 'transition-message';
    message.textContent = transition.message;

    const targetLabel = document.createElement('span');
    targetLabel.className = 'transition-target';
    targetLabel.textContent = target ? `→ ${target.name}` : '→ цель из v1 не передаётся';

    const meta = document.createElement('span');
    meta.className = 'transition-meta';
    meta.textContent = `transition id=${transition.id}${target ? ` · state id=${target.id}` : ''}`;

    button.append(message, targetLabel, meta);
    fragment.append(button);
  }

  elements.transitions.replaceChildren(fragment);
  elements.transitionsEmpty.hidden = machine.transitions.length > 0;
}

function renderHistory() {
  elements.historyCount.textContent = `${session.history.length}`;
  elements.historyEmpty.hidden = session.history.length > 0;

  const fragment = document.createDocumentFragment();
  for (const entry of session.history) {
    const item = document.createElement('li');

    const index = document.createElement('span');
    index.className = 'history-index';
    index.textContent = `#${entry.index}`;

    const body = document.createElement('div');
    const message = document.createElement('div');
    message.className = 'history-message';
    message.textContent = entry.message;
    const route = document.createElement('div');
    route.className = 'history-route';
    route.textContent = `${entry.from} → ${entry.to}`;
    body.append(message, route);

    const at = document.createElement('span');
    at.className = 'history-time';
    at.textContent = entry.at;

    item.append(index, body, at);
    fragment.append(item);
  }
  elements.history.replaceChildren(fragment);
}

function render() {
  renderCurrent();
  renderStates();
  renderTransitions();
  renderHistory();
}

async function load({ keepHistory = false } = {}) {
  clearError();
  const schema = await api.listStates();
  session.schema = schema;
  session.machine = new FrontendStateMachine(schema);
  if (!keepHistory) session.history = [];
  elements.schema.textContent = JSON.stringify(schema, null, 2);
  render();
}

async function performTransition(button, transition) {
  button.disabled = true;
  clearError();
  try {
    const from = session.machine.current;
    const result = await api.transition(session.machine.stateId, transition.id);
    session.machine.apply(result.currentState);
    session.counter += 1;
    session.history.unshift({
      index: session.counter,
      message: transition.message,
      from: from.name,
      to: session.machine.current.name,
      at: time(),
    });
    render();
  } catch (error) {
    showError(`${error.code}: ${error.message}`);
    render();
  }
}

elements.transitions.addEventListener('click', (event) => {
  const button = event.target.closest('[data-transition]');
  if (!button || !session.machine) return;
  const transitionId = Number(button.dataset.transition);
  const transition = session.machine.transitions.find((item) => item.id === transitionId);
  if (!transition) return;
  performTransition(button, transition);
});

elements.reload.addEventListener('click', () => {
  load({ keepHistory: true }).catch((error) => showError(error.message));
});

elements.mode.addEventListener('change', () => {
  api = new ApiClient({ mode: elements.mode.value, onLog: pushLog });
  session.counter = 0;
  load().catch((error) => showError(error.message));
});

elements.toggleJson.addEventListener('click', () => {
  const hidden = elements.schema.hidden;
  elements.schema.hidden = !hidden;
  elements.log.hidden = hidden;
  elements.toggleJson.textContent = hidden ? 'Скрыть JSON' : 'JSON схемы';
});

load().catch((error) => showError(error.message));
