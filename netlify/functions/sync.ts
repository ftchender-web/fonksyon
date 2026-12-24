import type { Config } from "@netlify/functions";
import { asc, gt, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { records } from "../../db/schema.js";

const KINDS = new Set(["habit", "log", "task", "tx", "goal", "settings"]);
const MAX_CHANGES = 2000;
const MAX_PULL = 5000;

type IncomingRecord = {
  id: string;
  kind: string;
  data: unknown;
  deleted?: boolean;
  updatedAt: number;
};

function isValid(r: unknown): r is IncomingRecord {
  if (!r || typeof r !== "object") return false;
  const x = r as Record<string, unknown>;
  return (
    typeof x.id === "string" &&
    x.id.length > 0 &&
    x.id.length <= 120 &&
    typeof x.kind === "string" &&
    KINDS.has(x.kind) &&
    typeof x.updatedAt === "number" &&
    Number.isFinite(x.updatedAt) &&
    x.data !== undefined &&
    JSON.stringify(x.data).length < 400_000
  );
}

export default async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  let body: { since?: unknown; changes?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const since = typeof body.since === "number" && body.since >= 0 ? body.since : 0;
  const changes = Array.isArray(body.changes) ? body.changes.filter(isValid).slice(0, MAX_CHANGES) : [];

  try {
    // Push: last write wins, based on the client's modification time.
    for (let i = 0; i < changes.length; i += 200) {
      const chunk = changes.slice(i, i + 200).map((c) => ({
        id: c.id,
        kind: c.kind,
        data: c.data,
        deleted: Boolean(c.deleted),
        updatedAt: Math.round(c.updatedAt),
      }));
      await db
        .insert(records)
        .values(chunk)
        .onConflictDoUpdate({
          target: records.id,
          set: {
            kind: sql`excluded.kind`,
            data: sql`excluded.data`,
            deleted: sql`excluded.deleted`,
            updatedAt: sql`excluded.updated_at`,
            rev: sql`nextval('records_rev_seq')`,
            syncedAt: sql`now()`,
          },
          setWhere: sql`${records.updatedAt} < excluded.updated_at`,
        });
    }

    // Pull: everything that changed since the client's last known revision.
    const rows = await db
      .select({
        id: records.id,
        kind: records.kind,
        data: records.data,
        deleted: records.deleted,
        updatedAt: records.updatedAt,
        rev: records.rev,
      })
      .from(records)
      .where(gt(records.rev, since))
      .orderBy(asc(records.rev))
      .limit(MAX_PULL);

    const rev = rows.length ? rows[rows.length - 1].rev : since;
    return Response.json(
      { rev, more: rows.length === MAX_PULL, records: rows },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (err) {
    console.error("sync failed", err);
    return Response.json({ error: "Sync failed" }, { status: 500 });
  }
};

export const config: Config = {
  path: "/api/sync",
};
