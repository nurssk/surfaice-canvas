// The world both the editor and the export draw: one panorama, seven slides of 1080 × 1350 side by side.
export const W = 1080, H = 1350, N = 7, PW = W * N;
export const BALLS = { rose: "Красный", lease: "Коралл", sunrise: "Оранжевый", amber: "Янтарь", estimating: "Бирюза", sky: "Голубой", development: "Сирень", dusk: "Фиолетовый", ink: "Графит" };
export const art = n => `/art/${n}`;
export const ballArt = it => art(`ball-${BALLS[it.c] ? it.c : "sky"}${it.snow ? "-snow" : ""}.webp`);
// the ground under every slide: warm paper with grain, as in Surfaice's own posts, a soft aurora wash flowing across all slides, or the Sulu Sky silk. One choice for the whole board, kept in the item "bg".
export const GROUNDS = { glow: "Сияние", paper: "Бумага", sky: "Голубой" }, PAPER = "#f4f2ed";
// the type of one text: Mona Sans for words, Instrument Serif for headlines as in the posts, Geist Mono for the //SURF(AI)CE: mark
export const FONTS = { sans: ["Mona Sans", '"Mona Sans"'], serif: ["Instrument Serif", '"Instrument Serif"'], mono: ["Geist Mono", '"Geist Mono"'] };
export const family = it => `${(FONTS[it.font] ?? FONTS.sans)[1]}, system-ui, sans-serif`;
export const ground = items => { const b = items.get("bg"); return b && !b.gone && GROUNDS[b.v] ? b.v : "paper"; };
// a little snow over the ground: the same flakes for slide i every time, in the editor and in the export
const seeded = a => () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function snow(x, i, g) {
  const r = seeded(i * 7919 + 17), tone = g === "sky" ? "255,255,255" : "150,170,200";
  for (let k = 0; k < 26; k++) {
    const px = 20 + r() * (W - 40), py = 20 + r() * (H - 40), rad = 1.6 + r() ** 3 * 6, a = (g === "sky" ? .45 : .22) + r() * .25;
    const f = x.createRadialGradient(px, py, 0, px, py, rad); f.addColorStop(0, `rgba(${tone},${a})`); f.addColorStop(.55, `rgba(${tone},${a * .7})`); f.addColorStop(1, `rgba(${tone},0)`);
    x.fillStyle = f; x.beginPath(); x.arc(px, py, rad, 0, Math.PI * 2); x.fill();
  }
}
export const SNOW_Z = 5;
export const groundArt = (i, small, g = "sky") => art(g === "paper" ? `bg-paper${small ? "-1x" : ""}.webp` : g === "glow" ? `bg-glow-${i + 1}${small ? "-1x" : ""}.webp` : `bg-sky-${i + 1}${small ? "-1x" : ""}.webp`);
export const THREAD_Z = 70;
// the thread a bauble hangs on, or null: it runs up to the top edge of the slide
export const thread = it => {
  if (it.t !== "ball" || !it.thread || it.gone) return null; const y2 = it.y - it.r * 1.16; if (y2 <= 0) return null;
  return { x: it.x, y1: 0, y2, w: Math.max(2, it.r * .012), color: "rgba(5,5,5,.28)" };
};
export const list = items => [...items.entries()].filter(([, it]) => !it.gone).map(([id, it]) => ({ id, ...it }));
// a picture stays on its own slide: the part that runs past the slide edge is cut, so a big sphere can be cropped by the frame
export const cut = it => { const L = slideOf(it) * W; return [Math.max(0, -it.y), Math.max(0, it.x + it.w - L - W), Math.max(0, it.y + it.h - H), Math.max(0, L - it.x)]; };
export const slideOf = it => Math.floor((it.t === "ball" ? it.x : it.t === "img" ? it.x + it.w / 2 : it.x + 1) / W);
export const gaps = t => (String(t).match(/«[^»]*»/g) ?? []).length; // words in «guillemets» are placeholders
