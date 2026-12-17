// bun restyle.ts <host> — one-off: lays the board out in the calm look of Surfaice's own posts.
// Warm paper, Instrument Serif headlines, Mona Sans in warm grey below them, the //SURF(AI)CE: mark on every slide,
// figures in icy blue, a Sulu Aura sphere melting off the cover and the last slide. Baubles and their threads go.
const host = process.argv[2] ?? "http://localhost:4321", key = process.env.CANVAS_KEY ?? "";
const call = (ops: unknown[]) => fetch(host + "/api/sync", { method: "POST", headers: { "x-canvas-key": key }, body: JSON.stringify({ me: { id: "restyle", name: "Claude" }, since: 0, ops }) }).then(r => { if (!r.ok) throw Error(String(r.status)); return r.json(); });
const { items } = await call([]), ops: { id: string; set: object }[] = [];
const X = (slide: number, x: number) => (slide - 1) * 1080 + x;
const INK = "#111111", GREY = "#6f6c66", ICE = "#1c69bf";
const serif = (size: number) => ({ font: "serif", weight: 400, size, lh: 1.0, ls: -0.01 });
const sans = (size: number, weight = 400) => ({ font: "sans", weight, size, lh: 1.3, ls: -0.005 });
const put = (id: string, set: object) => ops.push({ id, set });
const text = (id: string, slide: number, x: number, y: number, style: object, color: string, more: object = {}) => put(id, { t: "text", x: X(slide, x), y, color, z: 100, align: "left", o: 1, ...style, ...more });

// the mark on every slide, as in the posts
for (let s = 1; s <= 7; s++) {
  put(s === 1 ? "logo1" : `mark${s}`, { t: "img", src: "mark-ink.png", x: X(s, 88), y: 86, w: 40, h: 40, z: 100, o: 1 });
  text(s === 1 ? "logo1t" : `markt${s}`, s, 140, 88, { font: "mono", weight: 400, size: 28, lh: 1.3, ls: 0 }, INK, { text: "//SURF(AI)CE:" });
}
for (const id of ["b-cover", "b-2", "b-40", "b-new1", "b-new2", "b-new3", "b-6", "b-year", "logo7", "logo7t"]) if (items[id] && !items[id].gone) put(id, { gone: true });

// 1 cover
text("cover", 1, 88, 230, serif(150), INK);
text("cover2", 1, 88, 700, sans(40), GREY, { text: "A year of Surfaice, in seven slides." });
put("aura1", { t: "img", src: "aura-drift.webp", x: X(1, -120), y: 560, w: 1320, h: 1650, z: 10, o: 1 });
// 2 the tax packet
text("tax", 2, 88, 230, serif(72), INK);
text("n40", 2, 88, 520, serif(190), GREY); text("n40s", 2, 92, 716, sans(38), GREY);
text("n25", 2, 88, 840, serif(190), ICE); text("n25s", 2, 92, 1036, sans(38), ICE);
// 3 the lease team
text("l25", 3, 88, 230, serif(96), GREY); text("l100", 3, 88, 600, serif(96), INK);
// 4 numbers
text("y0", 4, 88, 230, serif(96), INK);
[["y1", "y1s", 380], ["y2", "y2s", 630], ["y3", "y3s", 880]].forEach(([n, l, y]) => { text(n as string, 4, 88, y as number, serif(170), ICE); text(l as string, 4, 92, (y as number) + 172, sans(38), GREY); });
// 5 new this year
text("new0", 5, 88, 230, serif(96), INK);
text("new1", 5, 88, 420, sans(44, 500), INK); text("new1s", 5, 88, 536, sans(38), GREY);
text("new2", 5, 88, 700, sans(44, 500), INK); text("new2s", 5, 88, 758, sans(38), GREY);
text("new3", 5, 88, 920, sans(44, 500), GREY);
// 6 what went wrong
text("wrong", 6, 88, 230, serif(130), INK); text("wrongs", 6, 88, 520, sans(44), GREY);
// 7 thank you
text("bye", 7, 88, 230, serif(150), INK);
text("url", 7, 88, 560, { font: "mono", weight: 400, size: 32, lh: 1.3, ls: 0 }, GREY);
put("aura7", { t: "img", src: "aura-drift.webp", x: X(7, -40), y: 700, w: 1240, h: 1550, z: 10, o: 1 });
put("bg", { t: "bg", v: "paper" });
const r = await call(ops); console.log(ops.length, "changes, rev", r.rev);
