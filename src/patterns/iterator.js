export class StateIterator {
  #items;
  #index = 0;

  constructor(items) {
    this.#items = items;
  }

  hasNext() {
    return this.#index < this.#items.length;
  }

  next() {
    if (!this.hasNext()) {
      return null;
    }
    const item = this.#items[this.#index];
    this.#index += 1;
    return item;
  }

  reset() {
    this.#index = 0;
    return this;
  }
}

export class StateCollection {
  #items;

  constructor(items = []) {
    this.#items = [...items];
  }

  get size() {
    return this.#items.length;
  }

  iterator() {
    return new StateIterator(this.#items);
  }

  toArray() {
    const iterator = this.iterator();
    const result = [];
    while (iterator.hasNext()) {
      result.push(iterator.next());
    }
    return result;
  }

  find(predicate) {
    const iterator = this.iterator();
    while (iterator.hasNext()) {
      const item = iterator.next();
      if (predicate(item)) return item;
    }
    return null;
  }
}
