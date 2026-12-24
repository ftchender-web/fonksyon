import { sql } from "drizzle-orm";
import { bigint, boolean, index, jsonb, pgSequence, pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Every change gets a new revision number so devices can ask "what changed since rev N?"
export const recordsRev = pgSequence("records_rev_seq");

// One generic, local-first record store: habits, habit check-ins, tasks,
// money entries, savings goals and settings all live here as typed JSON.
export const records = pgTable(
  "records",
  {
    id: text().primaryKey(),
    kind: text().notNull(),
    data: jsonb().notNull(),
    deleted: boolean().notNull().default(false),
    // Client-side modification time (ms) used for last-write-wins.
    updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
    rev: bigint({ mode: "number" })
      .notNull()
      .default(sql`nextval('records_rev_seq')`),
    syncedAt: timestamp("synced_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("records_rev_idx").on(t.rev), index("records_kind_idx").on(t.kind)],
);
