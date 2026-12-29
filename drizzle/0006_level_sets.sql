CREATE TABLE level_sets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  levels TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
ALTER TABLE competition_rounds ADD COLUMN level_set_id INTEGER REFERENCES level_sets(id);
