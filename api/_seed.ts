// The first state of an empty board: the layout, with placeholders where customer stories go. World units are slide pixels; slide n starts at x = (n - 1) * 1080.
// Real words and figures live only in the board itself (.data/ or the Blob store), never in this repository.
type Item = Record<string, unknown> & { t: string };
const items: Record<string, Item> = {};
const at = (slide: number, x: number) => (slide - 1) * 1080 + x;
const WHITE = "#ffffff", INK = "#050505", SOFT_W = "#e3e9f7", SOFT_I = "#33414f", TODO = "#4a5a6b";
const big = { size: 116, lh: 1.02, ls: -0.04 }, mid = { size: 78, lh: 1.06, ls: -0.032 }, fig = { size: 138, lh: 1, ls: -0.05 }, body = { size: 44, lh: 1.28, ls: -0.012 };
const text = (id: string, s: number, x: number, y: number, style: object, color: string, t: string) => (items[id] = { t: "text", x: at(s, x), y, text: t, weight: 500, color, z: 100, ...style });
const ball = (id: string, x: number, y: number, r: number, c: string, o: object = {}) => (items[id] = { t: "ball", x, y, r, c, snow: false, thread: true, a: 0, z: 90, ...o });
const img = (id: string, src: string, s: number, x: number, y: number, w: number, h: number, z = 80) => (items[id] = { t: "img", src, x: at(s, x), y, w, h, z });
const note = (id: string, s: number, color: string, t: string) => (items[id] = { t: "note", x: at(s, 0), y: 1440, w: 520, text: t, color, z: 1000 });

["Обложка", "История клиента 1", "История клиента 2", "Год в цифрах", "Новое за год", "Что пошло не так", "Спасибо"].forEach((name, i) => (items["slide" + (i + 1)] = { t: "slide", i, name, out: true }));

ball("b-cover", 786, 350, 238, "rose", { snow: true }); ball("b-edge12", 1092, 238, 74, "sky");
img("logo1", "mark-white.png", 1, 88, 187, 54, 54, 100); text("logo1t", 1, 158, 186, { ...body, ls: -0.025 }, WHITE, "Surfaice");
text("cover", 1, 88, 612, big, WHITE, "What our\ncustomers got\ndone in 2026");

ball("b-40", 1430, 372, 240, "lease", { snow: true }); ball("b-2", 1944, 552, 60, "lease");
text("n40", 2, 88, 650, fig, WHITE, "«00» min"); text("n40s", 2, 88, 788, body, SOFT_W, "by hand");
text("n25", 2, 606, 650, fig, WHITE, "«0» min"); text("n25s", 2, 606, 788, body, SOFT_W, "with Surfaice");
text("tax", 2, 88, 878, body, WHITE, "«The same task, timed by a customer»");

text("l25", 3, 88, 176, mid, WHITE, "«The team» used to\ndo «00» leases\na year."); img("strand25", "strand-25.webp", 3, 80, 452, 920, 100);
text("l100", 3, 88, 600, mid, WHITE, "Now they do «000»,\nwith the same people."); img("strands", "strands-hundreds.webp", 3, 0, 782, 1080, 208);

text("y0", 4, 88, 184, mid, INK, "The year in numbers"); ball("b-year", 4128, 486, 124, "dusk", { snow: true }); ball("b-edge45", 4322, 178, 50, "rose");
text("y1", 4, 88, 336, fig, TODO, "«0,000»"); text("y1s", 4, 88, 474, body, INK, "stores on Surfaice");
text("y2", 4, 88, 546, fig, TODO, "«00,000»"); text("y2s", 4, 88, 684, body, INK, "leases read");
text("y3", 4, 88, 756, fig, TODO, "«000,000»"); text("y3s", 4, 88, 894, body, INK, "documents checked");

text("new0", 5, 336, 168, mid, INK, "New this year");
ball("b-new1", 4496, 382, 86, "estimating"); ball("b-new2", 4496, 628, 86, "development"); ball("b-new3", 4496, 874, 86, "dusk"); ball("b-edge56", 5352, 214, 62, "rose");
text("new1", 5, 336, 298, body, INK, "The Store Development\nAI Playbook"); text("new1s", 5, 336, 411, body, SOFT_I, "A 30-minute read on a year of\nAI in retail store development");
text("new2", 5, 336, 546, body, INK, "A video library"); text("new2s", 5, 336, 602, body, SOFT_I, "Product walkthroughs\nat surfaice.pro/videos");
text("new3", 5, 336, 792, body, TODO, "«Third launch»\n«Who it helps, in one line»");

text("wrong", 6, 88, 330, big, INK, "One thing we\ngot wrong"); text("wrongs", 6, 88, 603, { ...body, size: 52 }, TODO, "«What happened, and what\nwe changed because of it»");
img("hook", "hook.webp", 6, 738, 30, 48, 242); ball("b-fallen", 6168, 1109, 150, "ink", { thread: false, a: 36, z: 40 });
ball("b-6", 6370, 226, 84, "dusk"); ball("b-edge67", 6500, 160, 44, "sky");

text("bye", 7, 88, 196, big, INK, "Thank you.\nSee you in 2027."); img("sun", "sun.webp", 7, 334, 540, 592, 592, 10);
img("logo7", "mark-ink.png", 7, 88, 1239, 54, 54, 100); text("logo7t", 7, 158, 1238, { ...body, ls: -0.025 }, INK, "Surfaice"); text("url", 7, 750, 1238, body, INK, "surfaice.pro");

note("h1", 1, "", "Двойной клик по тексту, чтобы править. Слова в «» это заглушки, экспорт о них предупредит.");
export default items;
