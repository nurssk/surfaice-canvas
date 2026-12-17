// The whole backend: one endpoint that takes a person's edits and returns everyone else's.
// The board is one JSON file. Deployed it lives in a private Vercel Blob store, on localhost in .data/board.json.
// Two people saving at once: the write names the version it read (ifMatch), and the one who loses the race reads again and reapplies.
import { timingSafeEqual } from "node:crypto";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import seed from "./_seed.js";

type Item = Record<string, unknown> & { rev?: number; by?: string };
type Board = { rev: number; hour?: string; items: Record<string, Item> };
type Op = { id: string; set: Record<string, unknown> };
type Store = { read(): Promise<{ board: Board; tag?: string } | null>; write(b: Board, tag?: string): Promise<boolean>; backup(b: Board, name: string): Promise<void> };

const FILE = "canvas/board.json";
const blob: Store = {
  async read() { const r = await get(FILE, { access: "private", useCache: false }); return r?.stream ? { board: await new Response(r.stream).json(), tag: r.blob.etag } : null; },
  async write(b, tag) {
    // without a tag this is the first write: it must not replace a board somebody else has just started
    try { await put(FILE, JSON.stringify(b), { access: "private", contentType: "application/json", addRandomSuffix: false, ...(tag ? { ifMatch: tag, allowOverwrite: true } : { allowOverwrite: false }) }); return true; }
    catch (e) { if (e instanceof BlobPreconditionFailedError || (!tag && /already exists/i.test(String(e)))) return false; throw e; }
  },
  async backup(b, name) { await put(`canvas/backup/${name}.json`, JSON.stringify(b), { access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true }); },
};
const disk = (dir: string): Store => ({
  async read() { const { readFile } = await import("node:fs/promises"); try { return { board: JSON.parse(await readFile(`${dir}/board.json`, "utf8")) }; } catch (e: any) { if (e.code === "ENOENT") return null; throw e; } },
  async write(b) { const { mkdir, rename, writeFile } = await import("node:fs/promises"); await mkdir(dir, { recursive: true }); await writeFile(`${dir}/board.tmp`, JSON.stringify(b, null, 1)); await rename(`${dir}/board.tmp`, `${dir}/board.json`); return true; },
  async backup(b, name) { const { mkdir, writeFile } = await import("node:fs/promises"); await mkdir(`${dir}/backup`, { recursive: true }); await writeFile(`${dir}/backup/${name}.json`, JSON.stringify(b)); },
});
const store = () => {
  if (process.env.BLOB_READ_WRITE_TOKEN) return blob;
  if (process.env.VERCEL) throw new Error("BLOB_READ_WRITE_TOKEN is missing: connect a Blob store to this project");
  return disk(process.env.CANVAS_DIR ?? ".data");
};

const fresh = (): Board => ({ rev: 1, items: Object.fromEntries(Object.entries(seed).map(([id, it]) => [id, { ...it, rev: 1 }])) });
let turn: Promise<unknown> = Promise.resolve(); // edits that reach the same server wait for each other
async function save(ops: Op[], by: string): Promise<Board> {
  const s = store();
  for (let i = 0; i < 8; i++) {
    const was = await s.read(), board = was?.board ?? fresh();
    if (!ops.length && was) return board;
    if (ops.length) { board.rev++; for (const { id, set } of ops) board.items[id] = { ...board.items[id], ...set, rev: board.rev, by }; }
    const hour = new Date().toISOString().slice(0, 13).replace("T", "-"); // once an hour, a copy to go back to
    if (ops.length && was && board.hour !== hour) { await s.backup((await s.read())!.board, hour); board.hour = hour; }
    if (await s.write(board, was?.tag)) return board;
    await new Promise(r => setTimeout(r, 40 + Math.random() * 120 * (i + 1)));
  }
  throw new Error("busy");
}

const allowed = (given: string) => { const key = process.env.CANVAS_KEY; if (!key) return !process.env.VERCEL; const a = Buffer.from(given), b = Buffer.from(key); return a.length === b.length && timingSafeEqual(a, b); };
const ID = /^[\w-]{1,40}$/;
const clean = (ops: unknown): Op[] | null => {
  if (!Array.isArray(ops) || ops.length > 200) return null;
  for (const o of ops) if (!o || !ID.test(o.id) || ["__proto__", "constructor", "prototype"].includes(o.id) || typeof o.set !== "object" || !o.set || Array.isArray(o.set)) return null;
  return ops as Op[];
};
// who is here: best effort, kept in this server's memory, nothing depends on it
const people = new Map<string, { id: string; name: string; sel: string[]; seen: number }>();

export async function POST(req: Request): Promise<Response> {
  const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
  if (!allowed(req.headers.get("x-canvas-key") ?? "")) return json({ error: "key" }, 401);
  const raw = await req.text(); if (raw.length > 200_000) return json({ error: "too big" }, 413);
  let body: any; try { body = JSON.parse(raw); } catch { return json({ error: "bad json" }, 400); }
  const ops = clean(body.ops ?? []); if (!ops) return json({ error: "bad ops" }, 400);
  const since = Number(body.since) || 0, me = { id: String(body.me?.id ?? "").slice(0, 40), name: String(body.me?.name ?? "").slice(0, 40), sel: Array.isArray(body.me?.sel) ? body.me.sel.slice(0, 50).map(String) : [] };
  const run = turn.then(() => save(ops, me.name)); turn = run.catch(() => {});
  let board: Board; try { board = await run; } catch (e) { console.error(e); return json({ error: "storage" }, 503); }
  const now = Date.now(); if (me.id) people.set(me.id, { ...me, seen: now }); for (const [k, p] of people) if (now - p.seen > 15_000) people.delete(k);
  return json({ rev: board.rev, items: Object.fromEntries(Object.entries(board.items).filter(([, it]) => (it.rev ?? 0) > since)), people: [...people.values()].filter(p => p.id !== me.id).map(({ id, name, sel }) => ({ id, name, sel })) });
}
