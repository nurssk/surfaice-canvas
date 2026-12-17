// CANVAS_KEY=… bun send-board.ts https://host → puts the local board (.data/board.json) onto a deployed canvas, over what is there
const host = process.argv[2]; if (!host) throw new Error("Which canvas? bun send-board.ts https://host");
const { items } = await Bun.file(".data/board.json").json(), call = async (body: object) => { const r = await fetch(new URL("/api/sync", host), { method: "POST", headers: { "x-canvas-key": process.env.CANVAS_KEY ?? "" }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return r.json() as any; };
const there = (await call({ since: 0 })).items, ops = Object.entries<any>(items).map(([id, { rev, by, ...set }]) => ({ id, set: { gone: false, ...set } }));
for (const id of Object.keys(there)) if (!items[id]) ops.push({ id, set: { gone: true } } as any); // things only the starting layout had
await call({ me: { name: "Перенос" }, ops }); console.log(`${ops.length} things sent to ${host}`);
