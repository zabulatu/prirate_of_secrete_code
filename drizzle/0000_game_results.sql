CREATE TABLE game_results (
  id TEXT PRIMARY KEY NOT NULL,
  nickname TEXT NOT NULL CHECK (length(nickname) BETWEEN 1 AND 40),
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 3000),
  elapsed_ms INTEGER NOT NULL CHECK (elapsed_ms >= 0),
  tier TEXT NOT NULL CHECK (tier IN ('Captain', 'Navigator', 'Explorer')),
  completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
