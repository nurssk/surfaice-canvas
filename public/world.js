// The world both the editor and the export draw: one panorama, seven slides of 1080 × 1350 side by side.
export const W = 1080, H = 1350, N = 7, PW = W * N;
export const BALLS = { rose: "Красный", lease: "Коралл", sunrise: "Оранжевый", amber: "Янтарь", estimating: "Бирюза", sky: "Голубой", development: "Сирень", dusk: "Фиолетовый", ink: "Графит" };
export const art = n => `/art/${n}`;
export const ballArt = it => art(`ball-${BALLS[it.c] ? it.c : "sky"}${it.snow ? "-snow" : ""}.webp`);
// the ground under every slide: warm white paper (the ElevenLabs look) or the Sulu Sky silk. One choice for the whole board, kept in the item "bg".
export const GROUNDS = { paper: "Белый", sky: "Голубой" }, PAPER = "#fdfcfc";
export const ground = items => { const b = items.get("bg"); return b && !b.gone && GROUNDS[b.v] ? b.v : "paper"; };
// a little snow over the ground: the same flakes for slide i every time, in the editor and in the export
const seeded = a => () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function snow(x, i, g) {
  const r = seeded(i * 7919 + 17), tone = g === "sky" ? "255,255,255" : "132,160,198";
  for (let k = 0; k < 44; k++) {
    const px = 20 + r() * (W - 40), py = 20 + r() * (H - 40), rad = 2 + r() ** 3 * 9, a = (g === "sky" ? .5 : .32) + r() * .35;
    const f = x.createRadialGradient(px, py, 0, px, py, rad); f.addColorStop(0, `rgba(${tone},${a})`); f.addColorStop(.55, `rgba(${tone},${a * .75})`); f.addColorStop(1, `rgba(${tone},0)`);
    x.fillStyle = f; x.beginPath(); x.arc(px, py, rad, 0, Math.PI * 2); x.fill();
  }
  x.save(); x.lineCap = "round"; x.strokeStyle = `rgba(${tone},${g === "sky" ? .8 : .55})`;
  for (let k = 0; k < 2; k++) { // a few crystals, six arms with a twig on each
    const px = 60 + r() * (W - 120), py = 60 + r() * (H - 120), size = 12 + r() * 14; x.lineWidth = Math.max(1.6, size / 9);
    x.save(); x.translate(px, py); x.rotate(r() * Math.PI); x.beginPath();
    for (let arm = 0; arm < 6; arm++) { x.rotate(Math.PI / 3); x.moveTo(0, 0); x.lineTo(0, -size); const m = -size * .58, t = size * .3; x.moveTo(0, m); x.lineTo(-t, m - t); x.moveTo(0, m); x.lineTo(t, m - t); }
    x.stroke(); x.restore();
  }
  x.restore();
}
export const SNOW_Z = 5;
export const groundArt = (i, small) => art(`bg-sky-${i + 1}${small ? "-1x" : ""}.webp`);
export const THREAD_Z = 70;
// the thread a bauble hangs on, or null: it runs up to the top edge of the slide
export const thread = it => {
  if (it.t !== "ball" || !it.thread || it.gone) return null; const y2 = it.y - it.r * 1.16; if (y2 <= 0) return null;
  return { x: it.x, y1: 0, y2, w: Math.max(2, it.r * .012), color: "rgba(5,5,5,.28)" };
};
export const list = items => [...items.entries()].filter(([, it]) => !it.gone).map(([id, it]) => ({ id, ...it }));
export const slideOf = it => Math.floor((it.t === "ball" ? it.x : it.x + 1) / W);
export const gaps = t => (String(t).match(/«[^»]*»/g) ?? []).length; // words in «guillemets» are placeholders
