import { StateCollection } from '../patterns/iterator.js';
import { PrototypeRegistry, StatePrototype } from '../patterns/prototype.js';

const STATES_SQL = 'SELECT id, name, message FROM states ORDER BY id';
const TRANSITIONS_SQL = `
  SELECT t.id, t.from_state_id, t.to_state_id, t.message, target.name AS target_name
  FROM transitions t
  JOIN states target ON target.id = t.to_state_id
  ORDER BY t.id
`;

export class StateRepository {
  #db;
  #registry = new PrototypeRegistry();

  constructor(db) {
    this.#db = db;
    this.reload();
  }

  reload() {
    const states = this.#db.prepare(STATES_SQL).all();
    const transitions = this.#db.prepare(TRANSITIONS_SQL).all();
    const registry = new PrototypeRegistry();

    for (const row of states) {
      const prototype = new StatePrototype({
        id: row.id,
        name: row.name,
        message: row.message,
      });
      for (const transition of transitions) {
        if (transition.from_state_id !== row.id) continue;
        prototype.addTransition({
          id: transition.id,
          message: transition.message,
          to: transition.to_state_id,
          target: transition.target_name,
        });
      }
      registry.register(row.id, prototype);
    }

    this.#registry = registry;
  }

  collection() {
    return new StateCollection(this.#registry.createAll());
  }
}
