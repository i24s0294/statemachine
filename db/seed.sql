INSERT INTO states (id, name, message) VALUES
  (1, 'LOGIN', 'Пользователь выполняет вход'),
  (2, 'AUTHENTICATED', 'Пользователь успешно авторизован'),
  (3, 'LOGOUT', 'Пользователь вышел из системы'),
  (4, 'EXPIRED', 'Сессия истекла');

INSERT INTO transitions (id, from_state_id, to_state_id, message) VALUES
  (1, 1, 2, 'AUTH_SUCCESS'),
  (2, 1, 1, 'AUTH_ERROR'),
  (3, 2, 3, 'LOGOUT'),
  (4, 2, 4, 'EXPIRED'),
  (5, 3, 1, 'LOGIN'),
  (6, 4, 1, 'LOGIN');
