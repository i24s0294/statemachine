export class FrontendStateMachine {
  #states;
  #currentId;

  constructor(schema) {
    this.#states = new Map(schema.states.map((state) => [state.id, state]));
    this.#currentId = schema.initialState ?? schema.states[0]?.id ?? null;
  }

  get stateId() {
    return this.#currentId;
  }

  get current() {
    return this.#states.get(this.#currentId) ?? null;
  }

  get transitions() {
    return this.current?.transitions ?? [];
  }

  find(stateId) {
    return this.#states.get(stateId) ?? null;
  }

  targetOf(transition) {
    return this.find(transition.to ?? transition.toStateId ?? null);
  }

  apply(stateId) {
    if (!this.#states.has(stateId)) {
      throw new Error(`Автомат не знает состояние ${stateId}`);
    }
    this.#currentId = stateId;
  }
}
