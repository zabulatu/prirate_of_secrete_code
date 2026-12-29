CREATE TABLE competition_rounds (
  id TEXT PRIMARY KEY NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE competition_teams (
  id TEXT PRIMARY KEY NOT NULL,
  round_id TEXT NOT NULL REFERENCES competition_rounds(id),
  nickname TEXT NOT NULL COLLATE NOCASE CHECK (length(nickname) BETWEEN 1 AND 40),
  score INTEGER CHECK (score BETWEEN 0 AND 3000),
  elapsed_ms INTEGER CHECK (elapsed_ms >= 0),
  tier TEXT CHECK (tier IN ('Captain', 'Navigator', 'Explorer')),
  UNIQUE (round_id, nickname)
);
