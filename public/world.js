// The world both the editor and the export draw: one panorama, seven slides of 1080 × 1350 side by side.
export const W = 1080, H = 1350, N = 7, PW = W * N;
export const BALLS = { rose: "Красный", lease: "Коралл", sunrise: "Оранжевый", amber: "Янтарь", estimating: "Бирюза", sky: "Голубой", development: "Сирень", dusk: "Фиолетовый", ink: "Графит" };
export const art = n => `/art/${n}`;
export const ballArt = it => art(`ball-${BALLS[it.c] ? it.c : "sky"}${it.snow ? "-snow" : ""}.webp`);
// locked scenery: name, height on the slide, place in the stack. Things in the board sit between these by their own z.
export const SCENERY = [["sky", 0, H, 0], ["snowfall", 0, H, 20], ["street", 880, 470, 30], ["ground", 1060, 290, 50], ["wire", 0, 150, 60]];
export const THREAD_Z = 70;

const PINS = [-120, 560, 1290, 2000, 2700, 3400, 4080, 4800, 5450, 6080, 6800, 7700]; // the garland's own curve, the one in art/s*-wire.webp
export const wireY = X => { let i = 0; while (i < PINS.length - 2 && PINS[i + 1] < X) i++; const t = Math.min(1, Math.max(0, (X - PINS[i]) / (PINS[i + 1] - PINS[i]))); return 22 + 312 * t * (1 - t); };
const TONE = [[255, 255, 255], [255, 255, 255], [255, 255, 255], [255, 255, 255], [27, 60, 102], [44, 44, 72], [60, 42, 58], [74, 44, 42]];
// the thread a bauble hangs on, or null: it always runs up to the garland, wherever the bauble is dragged
export const thread = it => {
  if (it.t !== "ball" || !it.thread || it.gone) return null; const y1 = wireY(it.x), y2 = it.y - it.r * 1.16; if (y2 <= y1) return null;
  const u = Math.min(6.999, Math.max(0, it.x / PW * 7)), i = u | 0, c = TONE[i].map((v, k) => Math.round(v + (TONE[i + 1][k] - v) * (u - i)));
  return { x: it.x, y1, y2, w: Math.max(2, it.r * .012), color: `rgba(${c},.6)` };
};
export const list = items => [...items.entries()].filter(([, it]) => !it.gone).map(([id, it]) => ({ id, ...it }));
export const slideOf = it => Math.floor((it.t === "ball" ? it.x : it.x + 1) / W);
export const gaps = t => (String(t).match(/«[^»]*»/g) ?? []).length; // words in «guillemets» are placeholders
