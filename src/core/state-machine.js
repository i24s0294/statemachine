import { AppError } from '../errors.js';

export class StateMachine {
  #collection;

  constructor(collection) {
    this.#collection = collection;
  }

  all() {
    const iterator = this.#collection.iterator();
    const states = [];
    while (iterator.hasNext()) {
      states.push(iterator.next().toJSON());
    }
    return states;
  }

  find(stateId) {
    return this.#collection.find((state) => state.id === stateId);
  }

  state(stateId) {
    const state = this.find(stateId);
    if (!state) {
      throw new AppError(404, 'STATE_NOT_FOUND', `Состояние с id=${stateId} не найдено`);
    }
    return state;
  }

  execute(currentStateId, transitionId) {
    const state = this.state(currentStateId);
    const transition = state.transitions.find((item) => item.id === transitionId);
    if (!transition) {
      throw new AppError(409, 'INVALID_TRANSITION', 'Переход между указанными состояниями запрещён');
    }
    const target = this.state(transition.to);
    return {
      previousState: state.id,
      currentState: target.id,
      message: target.message,
    };
  }
}
