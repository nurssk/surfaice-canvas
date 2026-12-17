// Slides to files, in the browser: each one is painted at 2160 × 2700 from the same numbers the editor shows.
import { art, ballArt, family, slideOf, FONTS, ground, groundArt, H, list, snow, SNOW_Z, thread, THREAD_Z, W } from "./world.js";
const cache = {}, load = src => cache[src] ??= (async () => { const im = new Image(); im.src = src; await im.decode(); return im; })();
async function paint(items, i) {
  const c = document.createElement("canvas"); c.width = W * 2; c.height = H * 2; const x = c.getContext("2d"), X0 = i * W; x.scale(2, 2); x.translate(-X0, 0); x.imageSmoothingQuality = "high";
  const near = list(items).filter(it => ["text", "ball", "img"].includes(it.t)), jobs = [[0, async () => { x.drawImage(await load(groundArt(i, false, ground(items))), X0, 0, W, H); }], [SNOW_Z, async () => { x.save(); x.translate(X0, 0); snow(x, i, ground(items)); x.restore(); }]];
  for (const it of near) {
    const t = thread(it); if (t) jobs.push([THREAD_Z, async () => { x.strokeStyle = t.color; x.lineWidth = t.w; x.beginPath(); x.moveTo(t.x, t.y1); x.lineTo(t.x, t.y2); x.stroke(); }]);
    jobs.push([it.z ?? 100, async () => {
      x.save(); x.globalAlpha = it.o ?? 1;
      if (it.t === "img") { const L = slideOf(it) * W; x.beginPath(); x.rect(L, 0, W, H); x.clip(); x.drawImage(await load(art(it.src)), it.x, it.y, it.w, it.h); }
      if (it.t === "ball") { const im = await load(ballArt(it)); x.translate(it.x, it.y); x.rotate((it.a || 0) * Math.PI / 180); x.drawImage(im, -it.r * 1.1, -it.r * 1.28, it.r * 2.2, it.r * 2.36); }
      if (it.t === "text") {
        const lines = it.text.split("\n"), lh = it.size * it.lh, ls = it.size * it.ls; x.font = `${it.font === "serif" ? 400 : it.weight} ${it.size}px ${family(it)}`; x.fillStyle = it.color; x.textBaseline = "alphabetic";
        const m = x.measureText("Hg"), up = (lh - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent, own = "letterSpacing" in x; if (own) x.letterSpacing = ls + "px";
        const wide = s => own ? x.measureText(s).width : x.measureText(s).width + ls * [...s].length, full = Math.max(...lines.map(wide));
        lines.forEach((s, k) => { let at = it.x + (it.align === "right" ? full - wide(s) : it.align === "center" ? (full - wide(s)) / 2 : 0); const y = it.y + k * lh + up; if (own) x.fillText(s, at, y); else for (const ch of s) { x.fillText(ch, at, y); at += x.measureText(ch).width + ls; } });
      }
      x.restore();
    }]);
  }
  for (const [, job] of jobs.map((j, k) => [...j, k]).sort((a, b) => a[0] - b[0] || a[2] - b[2])) await job();
  return c;
}
const bytes = (c, type, q) => new Promise((ok, no) => c.toBlob(b => b ? b.arrayBuffer().then(a => ok(new Uint8Array(a))) : no(Error("no image")), type, q));
// a PDF with one picture per page: LinkedIn turns every page into an image anyway
function pdf(shots) {
  const enc = new TextEncoder(), out = [], at = []; let n = 0; const add = p => { const b = typeof p === "string" ? enc.encode(p) : p; out.push(b); n += b.length; }, obj = (id, ...p) => { at[id] = n; add(`${id} 0 obj\n`); p.forEach(add); add("\nendobj\n"); };
  add("%PDF-1.4\n"); obj(1, "<</Type/Catalog/Pages 2 0 R>>"); obj(2, `<</Type/Pages/Count ${shots.length}/Kids[${shots.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}]>>`);
  shots.forEach((s, i) => { const k = 3 + i * 3, draw = "q 810 0 0 1012.5 0 0 cm /I Do Q"; obj(k, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 810 1012.5]/Resources<</XObject<</I ${k + 1} 0 R>>>>/Contents ${k + 2} 0 R>>`); obj(k + 1, `<</Type/XObject/Subtype/Image/Width ${W * 2}/Height ${H * 2}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${s.length}>>stream\n`, s, "\nendstream"); obj(k + 2, `<</Length ${draw.length}>>stream\n${draw}\nendstream`); });
  const x = n; add(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(out, { type: "application/pdf" });
}
const save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000); };
export async function exportSlides(items, slides, kind, step = () => {}) {
  await Promise.all([...[400, 500, 600].map(w => document.fonts.load(`${w} 40px "Mona Sans"`)), ...Object.values(FONTS).map(([, f]) => document.fonts.load(`400 40px ${f}`))]); const shots = [];
  for (const [k, i] of slides.entries()) { step(k + 1, slides.length); const c = await paint(items, i); if (kind === "png") save(new Blob([await bytes(c, "image/png")], { type: "image/png" }), `surfaice-2026-${i + 1}.png`); else shots.push(await bytes(c, "image/jpeg", .93)); }
  if (kind === "pdf") save(pdf(shots), "surfaice-2026.pdf"); return shots;
}
