// The world both the editor and the export draw: one panorama, seven slides of 1080 × 1350 side by side.
export const W = 1080, H = 1350, N = 7, PW = W * N;
export const BALLS = { rose: "Красный", lease: "Коралл", sunrise: "Оранжевый", amber: "Янтарь", estimating: "Бирюза", sky: "Голубой", development: "Сирень", dusk: "Фиолетовый", ink: "Графит" };
export const art = n => `/art/${n}`;
export const ballArt = it => art(`ball-${BALLS[it.c] ? it.c : "sky"}${it.snow ? "-snow" : ""}.webp`);
// the ground under every slide, from the Sulu brand book: the Sky silk background, or plain paper. One choice for the whole board, kept in the item "bg".
export const GROUNDS = { sky: "Голубой", paper: "Белый" }, PAPER = "#fcfcfc";
export const ground = items => { const b = items.get("bg"); return b && !b.gone && GROUNDS[b.v] ? b.v : "sky"; };
export const groundArt = (i, small) => art(`bg-sky-${i + 1}${small ? "-1x" : ""}.webp`);
// the type for every text on the slides, one choice for the whole board, kept in the item "font"
export const FONTS = { fredoka: ["Играючий", '"Fredoka"'], bricolage: ["Живой", '"Bricolage Grotesque"'], mona: ["Строгий", '"Mona Sans"'] };
export const font = items => { const f = items.get("font"); return f && !f.gone && FONTS[f.v] ? f.v : "fredoka"; };
export const family = items => `${FONTS[font(items)][1]}, system-ui, sans-serif`;
export const THREAD_Z = 70;
// the thread a bauble hangs on, or null: it runs up to the top edge of the slide
export const thread = it => {
  if (it.t !== "ball" || !it.thread || it.gone) return null; const y2 = it.y - it.r * 1.16; if (y2 <= 0) return null;
  return { x: it.x, y1: 0, y2, w: Math.max(2, it.r * .012), color: "rgba(5,5,5,.28)" };
};
export const list = items => [...items.entries()].filter(([, it]) => !it.gone).map(([id, it]) => ({ id, ...it }));
export const slideOf = it => Math.floor((it.t === "ball" ? it.x : it.x + 1) / W);
export const gaps = t => (String(t).match(/«[^»]*»/g) ?? []).length; // words in «guillemets» are placeholders
