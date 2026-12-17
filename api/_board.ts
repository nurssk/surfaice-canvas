// The board and where it lives: one row in Postgres when deployed (DATABASE_URL, Neon's free plan is enough), .data/board.json on localhost.
// Two people saving at once: a write names the version it read, and the one who loses the race reads again and reapplies.
import { neon } from "@neondatabase/serverless";
import seed from "./_seed.js";

export type Item = Record<string, unknown> & { rev?: number; by?: string };
export type Board = { rev: number; hour?: string; items: Record<string, Item> };
export type Op = { id: string; set: Record<string, unknown> };
// read(since) leaves the board out when nothing is newer, so that people just looking cost next to nothing
export type Store = { read(since: number): Promise<{ rev: number; board: Board | null } | null>; write(b: Board, was?: number): Promise<boolean>; backup(b: Board, hour: string): Promise<void> };
type Query = (text: string, values?: unknown[]) => Promise<any[]>;

export function postgres(query: Query): Store {
  let ready: Promise<unknown> | undefined;
  const q: Query = async (t, v) => { await (ready ??= (async () => { await query("create table if not exists canvas_board (id int primary key, rev int not null, data jsonb not null)"); await query("create table if not exists canvas_backup (hour text primary key, data jsonb not null)"); })().catch(e => { ready = undefined; throw e; })); return query(t, v); };
  return {
    async read(since) { const [r] = await q("select rev, case when rev > $1 then data end as data from canvas_board where id = 1", [since]); return r ? { rev: r.rev, board: r.data } : null; },
    async write(b, was) { const rows = was === undefined ? await q("insert into canvas_board (id, rev, data) values (1, $1, $2::jsonb) on conflict do nothing returning rev", [b.rev, JSON.stringify(b)]) : await q("update canvas_board set rev = $1, data = $2::jsonb where id = 1 and rev = $3 returning rev", [b.rev, JSON.stringify(b), was]); return rows.length === 1; },
    async backup(b, hour) { await q("insert into canvas_backup (hour, data) values ($1, $2::jsonb) on conflict do nothing", [hour, JSON.stringify(b)]); },
  };
}
const disk = (dir: string): Store => ({
  async read() { const { readFile } = await import("node:fs/promises"); try { const board = JSON.parse(await readFile(`${dir}/board.json`, "utf8")); return { rev: board.rev, board }; } catch (e: any) { if (e.code === "ENOENT") return null; throw e; } },
  async write(b) { const { mkdir, rename, writeFile } = await import("node:fs/promises"); await mkdir(dir, { recursive: true }); await writeFile(`${dir}/board.tmp`, JSON.stringify(b, null, 1)); await rename(`${dir}/board.tmp`, `${dir}/board.json`); return true; },
  async backup(b, hour) { const { mkdir, writeFile } = await import("node:fs/promises"); await mkdir(`${dir}/backup`, { recursive: true }); await writeFile(`${dir}/backup/${hour}.json`, JSON.stringify(b)); },
});
let store: Store | undefined;
export const useStore = (s: Store) => { store = s; };
function open(): Store {
  if (store) return store; const url = process.env.DATABASE_URL;
  if (url) { const sql = neon(url); return (store = postgres((t, v) => sql.query(t, v) as Promise<any[]>)); }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is missing: connect a Neon database to this project");
  return (store = disk(process.env.CANVAS_DIR ?? ".data"));
}
const fresh = (): Board => ({ rev: 1, items: Object.fromEntries(Object.entries(seed).map(([id, it]) => [id, { ...it, rev: 1 }])) });

/** What is newer than `since`. */
export async function load(since: number): Promise<{ rev: number; board: Board | null }> {
  const s = open(); for (let i = 0; i < 3; i++) { const r = await s.read(since); if (r) return r; const b = fresh(); if (await s.write(b)) return { rev: b.rev, board: b }; } throw new Error("cannot start the board");
}
/** Adds one person's edits, field by field, and returns the board with everybody's. */
export async function save(ops: Op[], by: string): Promise<Board> {
  for (let i = 0; i < 12; i++) {
    const { rev, board } = await load(0), next: Board = { ...board!, rev: rev + 1, items: { ...board!.items } };
    for (const { id, set } of ops) next.items[id] = { ...next.items[id], ...set, rev: next.rev, by };
    next.hour = new Date().toISOString().slice(0, 13).replace("T", "-");
    if (await open().write(next, rev)) { if (board!.hour !== next.hour) await open().backup(board!, next.hour).catch(e => console.error("backup", e)); return next; } // once an hour, a copy to go back to
    await new Promise(r => setTimeout(r, 20 + Math.random() * 60 * (i + 1)));
  }
  throw new Error("busy");
}
