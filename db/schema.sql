PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS states (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  message TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS transitions (
  id INTEGER PRIMARY KEY,
  from_state_id INTEGER NOT NULL REFERENCES states(id) ON DELETE CASCADE,
  to_state_id INTEGER NOT NULL REFERENCES states(id) ON DELETE CASCADE,
  message TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_transitions_from_state ON transitions(from_state_id);
