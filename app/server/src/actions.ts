// Actions for STAMPED! — the passport database.
//
// Every finished interrogation is saved as one passport row. The site reads
// the leaderboard (top scores) and the latest judged passports from those
// rows, and a returning visitor can pull their saved passport back up by
// name. Abi's benchmark passport is seeded once through `savePassport`
// (declared as the post-submit action); the handler dedupes an identical
// name + country set so the seed never duplicates.

import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const passportShape = z.object({
  id: z.number(),
  name: z.string(),
  countries: z.array(z.string()),
  score: z.number(),
  rank: z.string(),
  verdict: z.string(),
  source: z.enum(["instagram", "manual", "mixed"]),
  caption: z.string().nullable(),
  cardSize: z.string().nullable(),
  created_at: z.string(),
});

type PassportRow = typeof schema.passports.$inferSelect;

function toPassport(row: PassportRow): z.infer<typeof passportShape> {
  let countries: string[] = [];
  try {
    const parsed: unknown = JSON.parse(row.countries);
    if (Array.isArray(parsed)) {
      countries = parsed.filter((c): c is string => typeof c === "string");
    }
  } catch {
    countries = [];
  }
  return {
    id: row.id,
    name: row.name,
    countries,
    score: row.score,
    rank: row.rank,
    verdict: row.verdict,
    source: row.source,
    caption: row.caption ?? null,
    cardSize: row.cardSize ?? null,
    created_at: row.createdAt.toISOString(),
  };
}

export const Actions = {
  listPassports: defineAction({
    description:
      "Lists the leaderboard (top scores) and the most recently judged passports saved in the database, plus the total number judged.",
    request: z.object({
      limit: z.number().int().positive().max(50).default(10),
    }),
    response: z.object({
      top: z.array(passportShape),
      recent: z.array(passportShape),
      total: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const all = await db.select().from(schema.passports);
      const recentRows = await db
        .select()
        .from(schema.passports)
        .orderBy(desc(schema.passports.id))
        .limit(args.limit);
      const topRows = [...all]
        .sort((a, b) => b.score - a.score || a.id - b.id)
        .slice(0, args.limit);
      return {
        top: topRows.map(toPassport),
        recent: recentRows.map(toPassport),
        total: all.length,
      };
    },
  }),

  savePassport: defineAction({
    description:
      "Saves one finished passport (name, stamped countries, score, rank, verdict, source) to the database and returns the saved row. An identical name + country set is returned as-is instead of duplicated.",
    request: z.object({
      name: z.string().trim().min(1).max(40),
      countries: z.array(z.string().min(1).max(60)).max(60),
      score: z.number().int().min(0).max(60),
      rank: z.string().min(1).max(80),
      verdict: z.string().min(1).max(600),
      source: z.enum(["instagram", "manual", "mixed"]),
    }),
    response: z.object({ passport: passportShape, created: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.passports)
        .where(eq(schema.passports.name, args.name))
        .orderBy(desc(schema.passports.id));
      const dupe = existing.find((row) => {
        const p = toPassport(row);
        return (
          p.countries.length === args.countries.length &&
          p.countries.every((c) => args.countries.includes(c))
        );
      });
      if (dupe) {
        return { passport: toPassport(dupe), created: false };
      }
      const [inserted] = await db
        .insert(schema.passports)
        .values({
          name: args.name,
          countries: JSON.stringify(args.countries),
          score: args.score,
          rank: args.rank,
          verdict: args.verdict,
          source: args.source,
        })
        .returning();
      if (!inserted) {
        throw new Error("savePassport: insert returned no rows");
      }
      ctx.invalidateQueries();
      return { passport: toPassport(inserted), created: true };
    },
  }),

  saveCardChoice: defineAction({
    description:
      "Records which brag-card size a visitor picked and the caption that goes with it, on their saved passport row.",
    request: z.object({
      id: z.number().int().positive(),
      caption: z.string().min(1).max(1000),
      cardSize: z.enum(["feed-1080x1350", "story-1080x1920"]),
    }),
    response: z.object({ passport: passportShape }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [updated] = await db
        .update(schema.passports)
        .set({ caption: args.caption, cardSize: args.cardSize })
        .where(eq(schema.passports.id, args.id))
        .returning();
      if (!updated) {
        throw new Error("saveCardChoice: no passport with that id");
      }
      ctx.invalidateQueries();
      return { passport: toPassport(updated) };
    },
  }),

  findPassport: defineAction({
    description:
      "Finds the most recent saved passport for a visitor name (case-insensitive), or returns null when that name has never been judged.",
    request: z.object({ name: z.string().trim().min(1).max(40) }),
    response: z.object({ passport: passportShape.nullable() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.passports)
        .orderBy(desc(schema.passports.id));
      const wanted = args.name.toLowerCase();
      const match = rows.find((row) => row.name.toLowerCase() === wanted);
      return { passport: match ? toPassport(match) : null };
    },
  }),
} satisfies ActionsModule;
