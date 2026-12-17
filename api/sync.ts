// The whole backend: one endpoint that takes a person's edits and returns everyone else's.
import { timingSafeEqual } from "node:crypto";
import { load, save, type Op } from "./_board.js";

const allowed = (given: string) => { const key = process.env.CANVAS_KEY; if (!key) return !process.env.VERCEL; const a = Buffer.from(given), b = Buffer.from(key); return a.length === b.length && timingSafeEqual(a, b); };
const ID = /^[\w-]{1,40}$/;
const clean = (ops: unknown): Op[] | null => {
  if (!Array.isArray(ops) || ops.length > 200) return null;
  for (const o of ops) if (!o || !ID.test(o.id) || ["__proto__", "constructor", "prototype"].includes(o.id) || typeof o.set !== "object" || !o.set || Array.isArray(o.set)) return null;
  return ops as Op[];
};
let turn: Promise<unknown> = Promise.resolve(); // edits that reach the same server wait for each other instead of racing
// who is here: best effort, kept in this server's memory, nothing depends on it
const people = new Map<string, { id: string; name: string; sel: string[]; seen: number }>();

export async function POST(req: Request): Promise<Response> {
  const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
  if (!allowed(req.headers.get("x-canvas-key") ?? "")) return json({ error: "key" }, 401);
  const raw = await req.text(); if (raw.length > 200_000) return json({ error: "too big" }, 413);
  let body: any; try { body = JSON.parse(raw); } catch { return json({ error: "bad json" }, 400); }
  const ops = clean(body?.ops ?? []); if (!ops) return json({ error: "bad ops" }, 400);
  const since = Math.max(0, Math.trunc(Number(body.since)) || 0), me = { id: String(body.me?.id ?? "").slice(0, 40), name: String(body.me?.name ?? "").slice(0, 40), sel: Array.isArray(body.me?.sel) ? body.me.sel.slice(0, 50).map(String) : [] };
  let now; try {
    if (ops.length) { const run = turn.then(() => save(ops, me.name)); turn = run.catch(() => {}); const board = await run; now = { rev: board.rev, board }; } else now = await load(since);
  } catch (e) { console.error(e); return json({ error: "storage" }, 503); }
  const t = Date.now(); if (me.id) people.set(me.id, { ...me, seen: t }); for (const [k, p] of people) if (t - p.seen > 15_000) people.delete(k);
  return json({ rev: now.rev, items: Object.fromEntries(Object.entries(now.board?.items ?? {}).filter(([, it]) => (it.rev ?? 0) > since)), people: [...people.values()].filter(p => p.id !== me.id).map(({ id, name, sel }) => ({ id, name, sel })) });
}
