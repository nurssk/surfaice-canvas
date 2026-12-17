// bun restyle.ts <host> — one-off: lays the board out in the calm look of Surfaice's own posts.
// Warm paper, Instrument Serif headlines, Mona Sans in warm grey below them, the //SURF(AI)CE: mark on every slide,
// figures in icy blue, a Sulu Aura sphere in a winter colour on every slide, and the last slide on ink under an aurora. Baubles go.
const host = process.argv[2] ?? "http://localhost:4321", key = process.env.CANVAS_KEY ?? "";
const call = (ops: unknown[]) => fetch(host + "/api/sync", { method: "POST", headers: { "x-canvas-key": key }, body: JSON.stringify({ me: { id: "restyle", name: "Claude" }, since: 0, ops }) }).then(r => { if (!r.ok) throw Error(String(r.status)); return r.json(); });
const { items } = await call([]), ops: { id: string; set: object }[] = [];
const X = (slide: number, x: number) => (slide - 1) * 1080 + x;
const INK = "#111111", GREY = "#6f6c66", ICE = "#1c69bf";
const serif = (size: number) => ({ font: "serif", weight: 400, size, lh: 1.0, ls: -0.01 });
const sans = (size: number, weight = 400) => ({ font: "sans", weight, size, lh: 1.3, ls: -0.005 });
const put = (id: string, set: object) => ops.push({ id, set });
const text = (id: string, slide: number, x: number, y: number, style: object, color: string, more: object = {}) => put(id, { t: "text", x: X(slide, x), y, color, z: 100, align: "left", o: 1, ...style, ...more });

// a Sulu Aura sphere: d is the sphere's width, (cx, cy) its centre on the slide. In the 4:5 files the sphere is 0.66 of the width, centred at 0.53, 0.51.
const sphere = (id: string, slide: number, name: string, d: number, cx: number, cy: number) => { const w = d / 0.66, h = w * 1.25; put(id, { t: "img", src: `aura-${name}.webp`, x: X(slide, cx - 0.53 * w), y: cy - 0.51 * h, w, h, z: 10, o: 1, gone: false }); };
const WHITE = "#ffffff", MIST = "#b9c3cc";
// the mark on every slide, as in the posts; white on the dark last slide
for (let s = 1; s <= 7; s++) {
  put(s === 1 ? "logo1" : `mark${s}`, { t: "img", src: s === 7 ? "mark-white.png" : "mark-ink.png", x: X(s, 88), y: 86, w: 40, h: 40, z: 100, o: 1 });
  text(s === 1 ? "logo1t" : `markt${s}`, s, 140, 88, { font: "mono", weight: 400, size: 28, lh: 1.3, ls: 0 }, s === 7 ? WHITE : INK, { text: "//SURF(AI)CE:" });
}
for (const id of ["b-cover", "b-2", "b-40", "b-new1", "b-new2", "b-new3", "b-6", "b-year", "logo7", "logo7t", "aura7", "cover2"]) if (items[id] && !items[id].gone) put(id, { gone: true });

// 1 cover: a big aurora sphere breaking out of the top right, the title low and large
sphere("aura1", 1, "polar", 940, 900, 350);
text("cover", 1, 88, 760, serif(156), INK);
// 2 the tax packet: the old time small, the new one huge
text("tax", 2, 88, 230, serif(72), INK);
sphere("aura2", 2, "drift", 260, 870, 640);
text("n40", 2, 88, 470, serif(120), GREY); text("n40s", 2, 92, 600, sans(38), GREY);
text("n25", 2, 80, 740, serif(320), ICE); text("n25s", 2, 92, 1070, sans(38), ICE);
// 3 the lease team: a teal sphere rising from the bottom right
text("l25", 3, 88, 230, serif(96), GREY); text("l100", 3, 88, 600, serif(96), INK);
sphere("aura3", 3, "tide", 860, 900, 1200);
// 4 numbers, big
text("y0", 4, 88, 230, serif(96), INK);
[["y1", "y1s", 370], ["y2", "y2s", 630], ["y3", "y3s", 890]].forEach(([n, l, y]) => { text(n as string, 4, 84, y as number, serif(210), ICE); text(l as string, 4, 92, (y as number) + 206, sans(38), GREY); });
sphere("aura4", 4, "night", 440, 930, 1240);
// 5 new this year: a small sphere for each line
text("new0", 5, 88, 230, serif(96), INK);
text("new1", 5, 260, 420, sans(44, 500), INK); text("new1s", 5, 260, 536, sans(38), GREY); sphere("aura5a", 5, "drift", 120, 150, 470);
text("new2", 5, 260, 700, sans(44, 500), INK); text("new2s", 5, 260, 758, sans(38), GREY); sphere("aura5b", 5, "polar", 120, 150, 740);
text("new3", 5, 260, 920, sans(44, 500), GREY); sphere("aura5c", 5, "night", 120, 150, 970);
// 6 what went wrong: a grey sphere sinking out of the bottom
text("wrong", 6, 88, 230, serif(130), INK); text("wrongs", 6, 88, 520, sans(44), GREY);
sphere("aura6", 6, "graphite", 760, 560, 1290);
// 7 thank you, on ink, under the northern lights
put("ink7", { t: "img", src: "aura-polar-ink.webp", x: X(7, 0), y: 0, w: 1080, h: 1350, z: 2, o: 1 });
text("bye", 7, 88, 900, serif(150), WHITE);
text("url", 7, 88, 1230, { font: "mono", weight: 400, size: 30, lh: 1.3, ls: 0 }, MIST);
put("bg", { t: "bg", v: "paper" });
const r = await call(ops); console.log(ops.length, "changes, rev", r.rev);
