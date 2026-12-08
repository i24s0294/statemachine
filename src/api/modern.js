import { AppError } from '../errors.js';
import { StateMachine } from '../core/state-machine.js';
import { parseTransitionBody } from '../validation.js';

export function createModernApi({ repository }) {
  const machine = new StateMachine(repository.collection());

  return {
    listStates() {
      const states = machine.all();
      return {
        version: 'v2',
        initialState: states[0]?.id ?? null,
        states,
      };
    },

    getState({ params }) {
      const stateId = Number(params.id);
      if (!Number.isInteger(stateId)) {
        throw new AppError(400, 'INVALID_STATE_ID', 'Идентификатор состояния должен быть числом');
      }
      return machine.state(stateId).toJSON();
    },

    transition({ body }) {
      const { currentState, transition } = parseTransitionBody(body);
      return machine.execute(currentState, transition);
    },
  };
}
