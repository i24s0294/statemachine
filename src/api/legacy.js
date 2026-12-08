import { AppError } from '../errors.js';
import { parseTransitionBody } from '../validation.js';

const STATES_SQL = 'SELECT id, name, message FROM states ORDER BY id';
const STATE_BY_ID_SQL = 'SELECT id, name, message FROM states WHERE id = ?';
const TRANSITIONS_SQL = 'SELECT id, from_state_id, to_state_id, message FROM transitions ORDER BY id';
const TRANSITIONS_BY_STATE_SQL =
  'SELECT id, message FROM transitions WHERE from_state_id = ? ORDER BY id';
const TRANSITION_SQL = 'SELECT id, to_state_id FROM transitions WHERE id = ? AND from_state_id = ?';

export function createLegacyApi(db) {
  return {
    listStates() {
      const states = db.prepare(STATES_SQL).all();
      const transitions = db.prepare(TRANSITIONS_SQL).all();

      return {
        version: 'v1',
        states: states.map((state) => ({
          id: state.id,
          name: state.name,
          message: state.message,
          transitions: transitions
            .filter((transition) => transition.from_state_id === state.id)
            .map((transition) => ({ id: transition.id, message: transition.message })),
        })),
      };
    },

    getState({ params }) {
      const stateId = Number(params.id);
      const state = db.prepare(STATE_BY_ID_SQL).get(stateId);
      if (!state) {
        throw new AppError(404, 'STATE_NOT_FOUND', `Состояние с id=${stateId} не найдено`);
      }
      return {
        id: state.id,
        name: state.name,
        message: state.message,
        transitions: db.prepare(TRANSITIONS_BY_STATE_SQL).all(stateId),
      };
    },

    transition({ body }) {
      const { currentState, transition } = parseTransitionBody(body);
      const row = db.prepare(TRANSITION_SQL).get(transition, currentState);
      if (!row) {
        throw new AppError(409, 'INVALID_TRANSITION', 'Переход между указанными состояниями запрещён');
      }
      const target = db.prepare(STATE_BY_ID_SQL).get(row.to_state_id);
      return {
        previousState: currentState,
        currentState: target.id,
        message: target.message,
      };
    },
  };
}
