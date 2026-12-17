// bun restyle.ts <host> — one-off: moves a board from the winter night scene to the Sulu brand ground.
// White text turns ink, the night props are hidden (gone, so undo-able by hand), the ground is set to the Sky silk.
const host = process.argv[2] ?? "http://localhost:4321", key = process.env.CANVAS_KEY ?? "";
const call = (ops: unknown[]) => fetch(host + "/api/sync", { method: "POST", headers: { "x-canvas-key": key }, body: JSON.stringify({ me: { id: "restyle", name: "Claude" }, since: 0, ops }) }).then(r => { if (!r.ok) throw Error(String(r.status)); return r.json(); });
const { items } = await call([]), ops: { id: string; set: object }[] = [];
const COLOR: Record<string, string> = { "#ffffff": "#050505", "#e3e9f7": "#33414f" };
for (const [id, it] of Object.entries<any>(items)) {
  if (it.gone) continue;
  if (it.t === "text" && COLOR[it.color]) ops.push({ id, set: { color: COLOR[it.color] } });
  if (it.t === "img" && it.src === "mark-white.png") ops.push({ id, set: { src: "mark-ink.png" } });
  if (["sun", "hook", "strands", "strand25", "b-fallen", "b-year"].includes(id) || id.startsWith("b-edge")) ops.push({ id, set: { gone: true } });
}
ops.push({ id: "bg", set: { t: "bg", v: "sky" } });
const r = await call(ops); console.log(ops.length, "changes, rev", r.rev);
