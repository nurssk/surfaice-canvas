// bun restyle.ts <host> — one-off: moves a board to the ElevenLabs look: warm white ground, thin large headlines, black ink, soft grey secondary text.
const host = process.argv[2] ?? "http://localhost:4321", key = process.env.CANVAS_KEY ?? "";
const call = (ops: unknown[]) => fetch(host + "/api/sync", { method: "POST", headers: { "x-canvas-key": key }, body: JSON.stringify({ me: { id: "restyle", name: "Claude" }, since: 0, ops }) }).then(r => { if (!r.ok) throw Error(String(r.status)); return r.json(); });
const { items } = await call([]), ops: { id: string; set: object }[] = [];
const COLOR: Record<string, string> = { "#050505": "#000000", "#ffffff": "#000000", "#33414f": "#5e5e5e", "#e3e9f7": "#5e5e5e" };
for (const [id, it] of Object.entries<any>(items)) {
  if (it.gone || it.t !== "text") continue; const set: Record<string, unknown> = {};
  if (COLOR[it.color]) set.color = COLOR[it.color];
  if (it.size >= 60) Object.assign(set, { weight: 300, ls: +(it.ls * .8).toFixed(3), lh: Math.max(it.lh, 1.04) });
  else if (!id.startsWith("logo") && ["new1", "new2"].indexOf(id) < 0) set.weight = 400;
  if (Object.keys(set).length) ops.push({ id, set });
}
ops.push({ id: "bg", set: { t: "bg", v: "paper" } });
const r = await call(ops); console.log(ops.length, "changes, rev", r.rev);
