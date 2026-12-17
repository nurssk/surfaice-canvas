// bun sulu-type.ts <host> <board.json> — one-off: puts the Sulu type back on every text (weight 500, the tracking and leading the board had before), from a saved copy of the board.
const [host, saved] = process.argv.slice(2), key = process.env.CANVAS_KEY ?? "";
const call = (ops: unknown[]) => fetch(host + "/api/sync", { method: "POST", headers: { "x-canvas-key": key }, body: JSON.stringify({ me: { id: "restyle", name: "Claude" }, since: 0, ops }) }).then(r => { if (!r.ok) throw Error(String(r.status)); return r.json(); });
const before = (await Bun.file(saved).json()).items, { items } = await call([]), ops: { id: string; set: object }[] = [];
for (const [id, it] of Object.entries<any>(items)) { const was = before[id]; if (it.gone || it.t !== "text" || !was) continue; ops.push({ id, set: { weight: was.weight, ls: was.ls, lh: was.lh } }); }
const r = await call(ops); console.log(ops.length, "texts, rev", r.rev);
