DROP TABLE IF EXISTS entry_details;
--> statement-breakpoint
DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE passports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  countries TEXT NOT NULL,
  score INTEGER NOT NULL,
  rank TEXT NOT NULL,
  verdict TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
