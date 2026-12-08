import { AppError } from './errors.js';

export function parseTransitionBody(body) {
  const currentState = Number(body?.currentState);
  const transition = Number(body?.transition);

  if (!Number.isInteger(currentState) || !Number.isInteger(transition)) {
    throw new AppError(
      400,
      'INVALID_REQUEST',
      'Поля currentState и transition обязательны и должны быть целыми числами',
    );
  }
  return { currentState, transition };
}
