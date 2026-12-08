export class StatePrototype {
  constructor({ id, name, message }) {
    this.id = id;
    this.name = name;
    this.message = message;
    this.transitions = [];
  }

  addTransition({ id, message, to, target }) {
    this.transitions.push({ id, message, to, target });
    return this;
  }

  clone() {
    const copy = new StatePrototype({
      id: this.id,
      name: this.name,
      message: this.message,
    });
    for (const transition of this.transitions) {
      copy.transitions.push({ ...transition });
    }
    return copy;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      message: this.message,
      transitions: this.transitions.map((transition) => ({ ...transition })),
    };
  }
}

export class PrototypeRegistry {
  #prototypes = new Map();

  register(key, prototype) {
    this.#prototypes.set(key, prototype);
    return this;
  }

  has(key) {
    return this.#prototypes.has(key);
  }

  get(key) {
    const prototype = this.#prototypes.get(key);
    if (!prototype) {
      throw new Error(`Прототип с ключом "${key}" не зарегистрирован`);
    }
    return prototype.clone();
  }

  createAll() {
    return [...this.#prototypes.values()].map((prototype) => prototype.clone());
  }

  keys() {
    return [...this.#prototypes.keys()];
  }
}
