import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// One finished passport per row: who was judged, which countries got
// stamped, the score, rank and verdict Stampwell handed down, and whether
// the stamps came from the Instagram demo scan, the manual interrogation,
// or a mix of both.
export const passports = sqliteTable("passports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  countries: text("countries").notNull(), // JSON array of country names
  score: integer("score").notNull(),
  rank: text("rank").notNull(),
  verdict: text("verdict").notNull(),
  source: text("source", { enum: ["instagram", "manual", "mixed"] }).notNull(),
  caption: text("caption"),
  cardSize: text("card_size"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
