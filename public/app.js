import { art, BALLS, ballArt, cut, family, FONTS, gaps, ground, groundArt, GROUNDS, H, list, N, PAPER, PW, slideOf, snow, SNOW_Z, thread, THREAD_Z, W } from "./world.js";
const $ = id => document.getElementById(id), el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const keep = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const view = $("view"), world = $("world"), artBox = $("art"), over = $("over");

/* ---------- the board, shared ---------- */
function tabId() { const n = crypto.randomUUID().slice(0, 8); try { return sessionStorage.canvasTab ??= n; } catch { return n; } } // the same person after a reload
const items = new Map(), nodes = new Map(), sel = new Set(), me = { id: tabId(), name: keep.get("canvas-name") ?? "" };
let rev = 0, people = [], waiting = new Map(), sending = null, timer = 0, editing = null, key = keep.get("canvas-key") ?? "";
const fromHash = () => { const k = new URLSearchParams(location.hash.slice(1)).get("key"); if (k) { key = k; keep.set("canvas-key", k); } }; fromHash();

function put(id, set) { items.set(id, { ...items.get(id), ...set }); waiting.set(id, { ...waiting.get(id), ...set }); draw(id); soon(120); }
const soon = ms => { clearTimeout(timer); timer = setTimeout(sync, ms); };
async function sync() {
  if (sending) return; const ops = waiting; waiting = new Map(); sending = ops; if (ops.size) say("Сохраняю…");
  try {
    const r = await fetch("/api/sync", { method: "POST", keepalive: ops.size > 0 && ops.size < 40, headers: { "x-canvas-key": key }, body: JSON.stringify({ me: { ...me, sel: [...sel] }, since: rev, ops: [...ops].map(([id, set]) => ({ id, set })) }) });
    if (r.status === 401) { back(ops); sending = null; return hello(true); } if (!r.ok) throw Error(r.status);
    const a = await r.json(); sending = null; rev = a.rev; people = a.people; const first = !nodes.size;
    for (const [id, it] of Object.entries(a.items)) { items.set(id, { ...it, ...waiting.get(id) }); draw(id); }
    say(waiting.size ? "Сохраняю…" : "Сохранено"); crowd(); if (first) open(); panels(Object.keys(a.items)); if (Object.keys(a.items).length || people.length) busy = Date.now(); next();
  } catch { back(ops); sending = null; say("Нет связи. Правки сохранятся, когда она вернётся.", true); soon(3000); }
}
// how soon to ask again: often while people work, rarely when alone, not at all in a hidden or forgotten tab, so the free database can sleep
let busy = Date.now(), touched = Date.now(), asleep = false;
function next() { if (waiting.size) return soon(60); asleep = document.hidden || Date.now() - touched > 600_000; if (asleep) { if (!document.hidden) say("Пауза, шевельните мышкой"); return; } soon(Date.now() - busy < 30_000 ? 1300 : 3000); }
for (const e of ["pointermove", "pointerdown", "keydown", "wheel", "focus"]) addEventListener(e, () => { touched = Date.now(); if (asleep && !document.hidden) { asleep = false; soon(0); } }, { passive: true, capture: true });
const back = ops => { for (const [id, set] of ops) waiting.set(id, { ...set, ...waiting.get(id) }); };
const say = (t, bad) => { if ($("state").textContent !== t) $("state").textContent = t; $("state").classList.toggle("bad", !!bad); };
addEventListener("pagehide", () => waiting.size && sync()); addEventListener("visibilitychange", () => !document.hidden && soon(0)); addEventListener("online", () => soon(0));
addEventListener("beforeunload", e => { if (waiting.size || sending?.size) e.preventDefault(); });

/* ---------- undo: what each gesture changed, field by field, for this person only ---------- */
const done = [], undone = [], snap = ids => new Map(ids.map(id => [id, items.has(id) ? { ...items.get(id) } : null]));
function commit(was) {
  const step = [...was].flatMap(([id, a]) => { const b = items.get(id), A = {}, B = {}; if (!a) return [[id, { gone: true }, { gone: false }]]; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k !== "rev" && k !== "by" && a[k] !== b[k]) { A[k] = a[k] ?? null; B[k] = b[k] ?? null; } return Object.keys(A).length ? [[id, A, B]] : []; });
  if (step.length) { done.push(step); undone.length = 0; } panels();
}
const travel = (from, to, k) => { const s = from.pop(); if (!s) return; to.push(s); for (const x of s) { put(x[0], x[k]); if (items.get(x[0]).gone) sel.delete(x[0]); } panels(); };
const change = (ids, f) => { const was = snap(ids); for (const id of ids) put(id, f(items.get(id), id)); commit(was); };
const picked = () => [...sel].filter(id => items.has(id) && !items.get(id).gone);

/* ---------- drawing ---------- */
const grounds = [...Array(N).keys()].map(i => artBox.appendChild(el("img", { className: "k", alt: "", draggable: false, style: `left:${i * W}px;top:0;width:${W}px;height:${H}px;z-index:0` })));
const flakes = [...Array(N).keys()].map(i => artBox.appendChild(Object.assign(document.createElement("canvas"), { width: W, height: H, className: "k", style: `position:absolute;left:${i * W}px;top:0;width:${W}px;height:${H}px;z-index:${SNOW_Z}` })));
let shownGround = "";
function paintGround() { const g = ground(items); if (g === shownGround) return; shownGround = g; flakes.forEach((c, i) => { const x = c.getContext("2d"); x.clearRect(0, 0, W, H); snow(x, i, g); }); artBox.style.background = g === "sky" ? "#cfe6f7" : PAPER; grounds.forEach((im, i) => { im.src = groundArt(i, true, g); }); $("ground")?.replaceChildren(...Object.entries(GROUNDS).map(([v, t]) => el("button", { textContent: t, ariaPressed: String(g === v), onclick: () => change(["bg"], () => ({ t: "bg", v })) }))); }
paintGround();
const NS = "http://www.w3.org/2000/svg", threads = document.createElementNS(NS, "svg"); threads.setAttribute("width", PW); threads.setAttribute("height", H); threads.setAttribute("class", "k"); threads.style.zIndex = THREAD_Z; artBox.append(threads);
const type = it => `font:${it.font === "serif" ? 400 : it.weight} ${it.size}px/${it.lh} ${family(it)};letter-spacing:${it.ls}em;color:${it.color};text-align:${it.align || "left"};`;
function draw(id) {
  const it = items.get(id); if (it.t === "bg") return paintGround(); if (it.t === "slide") return; let n = nodes.get(id);
  if (it.gone) { n?.remove(); n?.line?.remove(); nodes.delete(id); sel.delete(id); return; }
  if (!n) { n = el(it.t === "ball" || it.t === "img" ? "img" : "div", { draggable: false }); if (n.tagName === "IMG") n.alt = ""; n.dataset.id = id; nodes.set(id, n); (it.t === "note" ? $("notes") : artBox).append(n); }
  const base = `z-index:${it.z ?? 100};opacity:${it.o ?? 1};`; let css = "";
  if (it.t === "text") { css = `transform:translate(${it.x}px,${it.y}px);${type(it)}`; if (n.textContent !== it.text) n.textContent = it.text; }
  if (it.t === "note") { css = `transform:translate(${it.x}px,${it.y}px);width:${it.w}px;`; if (n.textContent !== it.text) n.textContent = it.text; }
  if (it.t === "img") { css = `left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;clip-path:inset(${cut(it).map(v => v + "px").join(" ")});`; if (n.dataset.src !== it.src) n.src = art(n.dataset.src = it.src); }
  if (it.t === "ball") { const r = it.r, s = ballArt(it); css = `left:${it.x - r * 1.1}px;top:${it.y - r * 1.28}px;width:${r * 2.2}px;height:${r * 2.36}px;transform-origin:50% ${128 / 2.36}%;transform:rotate(${it.a || 0}deg);`; if (n.dataset.src !== s) n.src = n.dataset.src = s;
    const t = thread(it); n.line ??= threads.appendChild(document.createElementNS(NS, "line")); n.line.style.display = t ? "" : "none"; if (t) for (const [k, v] of Object.entries({ x1: t.x, x2: t.x, y1: t.y1, y2: t.y2, stroke: t.color, "stroke-width": t.w })) n.line.setAttribute(k, v); }
  n.className = `${it.t}${it.t === "note" ? " " + (it.color || "") : ""}${it.lock ? " lock" : ""}`; n.style.cssText = base + css + (editing?.id === id ? "visibility:hidden;" : ""); frames();
}
const box = id => { const it = items.get(id), n = nodes.get(id); return it.t === "ball" ? [it.x - it.r, it.y - it.r, it.r * 2, it.r * 2] : it.t === "img" ? [it.x, it.y, it.w, it.h] : [it.x, it.y, n?.offsetWidth ?? 0, n?.offsetHeight ?? 0]; };

/* ---------- the camera ---------- */
let cam = { x: 0, y: 0, k: .5 }, due = 0;
const look = () => { world.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.k})`; $("pct").textContent = Math.round(cam.k * 100) + "%"; frames(); };
const zoom = (f, cx = view.clientWidth / 2, cy = view.clientHeight / 2) => { moved = true; const k = Math.min(4, Math.max(.06, cam.k * f)); cam.x = cx - (cx - cam.x) * k / cam.k; cam.y = cy - (cy - cam.y) * k / cam.k; cam.k = k; look(); };
function fit(from = 0, count = N) { moved = true; const w = view.clientWidth, h = view.clientHeight, k = Math.min((w - 48) / (W * count), (h - 110) / H); cam = { k, x: (w - W * count * k) / 2 - from * W * k, y: Math.max(44, (h - H * k) / 2 - 10) }; look(); }
// the first look: slides at full height from the left, until the person moves the camera
let moved = false; const open = () => { const k = Math.min(1, Math.max(.1, (view.clientHeight - 150) / H)); cam = { k, x: 24, y: 48 }; look(); };
new ResizeObserver(() => moved ? frames() : nodes.size && open()).observe(view);
const COLORS = ["#1668dc", "#b23c29", "#1a7640", "#8a5a00", "#6a3fb0", "#09728b"], tint = id => COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
function frames() { if (due) return; due = requestAnimationFrame(() => {
  due = 0; const { x, y, k } = cam, out = [], at = ([a, b, w, h]) => `left:${x + a * k}px;top:${y + b * k}px;width:${w * k}px;height:${h * k}px;`;
  for (let i = 0; i < N; i++) { out.push(el("div", { className: "name", textContent: `${i + 1} ${items.get("slide" + (i + 1))?.name ?? ""}`, style: `left:${x + i * W * k}px;top:${y - 22}px;width:${W * k - 8}px` })); if (i) out.push(el("div", { className: "cut", style: `left:${x + i * W * k}px;top:${y}px;height:${H * k}px` })); }
  for (const p of people) for (const id of p.sel) if (nodes.has(id)) out.push(el("div", { className: "box", style: at(box(id)) + `border-color:${tint(p.id)}` }, el("b", { textContent: p.name || "Гость", style: `background:${tint(p.id)}` })));
  const mine = picked(); for (const id of mine) { const b = box(id), e = el("div", { className: "box", style: at(b) }); out.push(e); if (mine.length === 1 && !items.get(id).lock && !editing) for (const [hx, hy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const h = el("div", { className: "h", style: `left:${hx * 100}%;top:${hy * 100}%;cursor:${hx === hy ? "nwse" : "nesw"}-resize` }); h.corner = [hx, hy]; e.append(h); } }
  over.replaceChildren(...out);
}); }

/* ---------- pointer and keys ---------- */
const fingers = new Map(); let act = null, space = false;
const pt = e => { const r = view.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
view.addEventListener("pointerdown", e => {
  if (e.target.closest("textarea")) return; stopEdit(); view.focus({ preventScroll: true }); moved = true; const p = pt(e); fingers.set(e.pointerId, p); view.setPointerCapture(e.pointerId);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()]; act = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]) }; return; }
  const pan = { pan: [p[0] - cam.x, p[1] - cam.y] }; if (space || e.button === 1) { act = pan; return view.classList.add("pan"); } if (e.button) return;
  if (e.target.corner) { const id = picked()[0], b = box(id), [hx, hy] = e.target.corner; act = { size: id, it: { ...items.get(id) }, b, from: [b[0] + (1 - hx) * b[2], b[1] + (1 - hy) * b[3]], hx, hy, was: snap([id]) }; return; }
  const id = e.target.closest?.("[data-id]")?.dataset.id;
  if (!id) { if (sel.size && !e.shiftKey) { sel.clear(); panels(); frames(); } act = pan; return view.classList.add("pan"); }
  if (e.shiftKey) sel.has(id) ? sel.delete(id) : sel.add(id); else if (!sel.has(id)) { sel.clear(); sel.add(id); } panels(); frames(); soon(60);
  const ids = picked().filter(i => !items.get(i).lock); act = { move: ids, p, at: ids.map(i => [items.get(i).x, items.get(i).y]), was: snap(ids), far: false };
});
view.addEventListener("pointermove", e => {
  if (!fingers.has(e.pointerId)) return; const p = pt(e); fingers.set(e.pointerId, p); if (!act) return;
  if (act.pinch) { if (fingers.size < 2) return; const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom(d / act.pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); act.pinch = d; return; }
  if (act.pan) { cam.x = p[0] - act.pan[0]; cam.y = p[1] - act.pan[1]; return look(); }
  if (act.move) { let dx = p[0] - act.p[0], dy = p[1] - act.p[1]; if (!act.far && Math.hypot(dx, dy) < 4) return; act.far = true; if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? dy = 0 : dx = 0; act.move.forEach((id, i) => put(id, { x: Math.round(act.at[i][0] + dx / cam.k), y: Math.round(act.at[i][1] + dy / cam.k) })); }
  if (act.size) {
    const { it, b, from: [ax, ay], hx, hy } = act, wx = (p[0] - cam.x) / cam.k, wy = (p[1] - cam.y) / cam.k, f = Math.max(.08, Math.abs(wx - ax) / b[2], Math.abs(wy - ay) / b[3]), w = b[2] * f, h = b[3] * f, x = hx ? ax : ax - w, y = hy ? ay : ay - h;
    if (it.t === "ball") put(act.size, { r: Math.round(w / 2), x: Math.round(x + w / 2), y: Math.round(y + h / 2) }); if (it.t === "img") put(act.size, { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
    if (it.t === "text") put(act.size, { size: Math.max(8, Math.round(it.size * f)), x: Math.round(x), y: Math.round(y) }); if (it.t === "note") { const nw = Math.max(160, Math.round(Math.abs(wx - ax))); put(act.size, { w: nw, x: Math.round(hx ? ax : ax - nw) }); }
  }
});
const lift = e => { fingers.delete(e.pointerId); view.classList.remove("pan"); if (act?.was && (act.far || act.size)) commit(act.was); act = null; };
view.addEventListener("pointerup", lift); view.addEventListener("pointercancel", lift);
view.addEventListener("dblclick", e => { const id = picked()[0]; if (id && sel.size === 1 && !e.target.corner) edit(id); });
view.addEventListener("wheel", e => { e.preventDefault(); moved = true; const u = e.deltaMode ? 16 : 1; if (e.ctrlKey || e.metaKey) zoom(Math.exp(-e.deltaY * u * .008), ...pt(e)); else { cam.x -= (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * u; cam.y -= (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * u; look(); } }, { passive: false });
addEventListener("keydown", e => {
  if (e.target.closest?.("input, textarea, select, dialog")) return; const mod = e.metaKey || e.ctrlKey, k = e.code, ids = picked().filter(i => !items.get(i).lock), by = e.shiftKey ? 10 : 1;
  if (mod && k === "KeyZ") { e.preventDefault(); return e.shiftKey ? travel(undone, done, 2) : travel(done, undone, 1); }
  if (mod && k === "KeyD") { e.preventDefault(); return copy(); }
  if (mod || e.target.closest?.("button") && (k === "Space" || k === "Enter")) return;
  if (k === "Space") { e.preventDefault(); space = true; } else if (k === "Escape") { sel.clear(); panels(); frames(); } else if (k === "Enter" && sel.size === 1) { e.preventDefault(); edit([...sel][0]); }
  else if (k === "Backspace" || k === "Delete") { e.preventDefault(); change(ids, () => ({ gone: true })); }
  else if (k.startsWith("Arrow") && ids.length) { e.preventDefault(); const [dx, dy] = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[k]; change(ids, it => ({ x: it.x + dx, y: it.y + dy })); }
});
addEventListener("keyup", e => e.code === "Space" && (space = false)); addEventListener("blur", () => space = false);

/* ---------- typing on the canvas ---------- */
function edit(id) {
  const it = items.get(id); if (!it || !["text", "note"].includes(it.t) || it.lock) return; const n = nodes.get(id), t = el("textarea", { value: it.text, spellcheck: false, className: it.t === "note" ? n.className : "", wrap: it.t === "note" ? "soft" : "off" }); t.setAttribute("aria-label", "Текст");
  editing = { id, t, was: snap([id]) }; const size = () => { const c = items.get(id); t.style.cssText = `left:${c.x}px;top:${c.y}px;z-index:2000;` + (c.t === "note" ? `width:${c.w}px;` : type(c) + "white-space:pre;"); n.textContent = t.value + (t.value.endsWith("\n") || !t.value ? "​" : ""); t.style.height = n.offsetHeight + "px"; if (c.t === "text") t.style.width = n.offsetWidth + c.size + "px"; frames(); };
  t.oninput = () => { put(id, { text: t.value }); size(); }; t.onblur = stopEdit; t.onkeydown = e => { e.stopPropagation(); if (e.key === "Escape") { stopEdit(); view.focus(); } };
  world.append(t); draw(id); size(); t.focus({ preventScroll: true }); t.select();
}
function stopEdit() { if (!editing) return; const { id, t, was } = editing; editing = null; t.onblur = null; t.remove(); if (!items.get(id).text.trim()) put(id, { gone: true }); else { nodes.get(id).textContent = ""; draw(id); } commit(was); }

/* ---------- adding things ---------- */
const middle = () => [(view.clientWidth / 2 - cam.x) / cam.k, (view.clientHeight / 2 - cam.y) / cam.k].map(Math.round);
function add(it) { stopEdit(); const id = `${it.t}-${crypto.randomUUID().slice(0, 8)}`, was = snap([id]); put(id, it); commit(was); sel.clear(); sel.add(id); panels(); frames(); return id; }
function copy() { const ids = picked(), made = ids.map(id => { const { rev, by, ...it } = items.get(id), n = `${it.t}-${crypto.randomUUID().slice(0, 8)}`; return [n, { ...it, lock: false, x: it.x + 40, y: it.y + 40 }]; }); if (!made.length) return; const was = snap(made.map(m => m[0])); made.forEach(m => put(...m)); commit(was); sel.clear(); made.forEach(m => sel.add(m[0])); panels(); frames(); }
$("addText").onclick = () => { const [x, y] = middle(); edit(add({ t: "text", x: Math.min(PW - 400, Math.max(0, x - 150)), y: Math.min(H - 100, Math.max(0, y)), text: "Text", size: 44, lh: 1.28, ls: -.012, weight: 500, color: "#000000", z: 100 })); };
$("addBall").onclick = () => { const [x, y] = middle(); add({ t: "ball", x: Math.min(PW, Math.max(0, x)), y: Math.min(H - 150, Math.max(200, y)), r: 90, c: "rose", snow: true, thread: true, a: 0, z: 90 }); };
$("addNote").onclick = () => { const x = middle()[0]; let y = H + 90; // below the notes already there
  for (const b of list(items).filter(i => i.t === "note").map(i => box(i.id)).sort((p, q) => p[1] - q[1])) if (b[0] < x + 420 && b[0] + b[2] > x && b[1] < y + 120 && b[1] + b[3] > y) y = Math.round(b[1] + b[3] + 24);
  edit(add({ t: "note", x, y, w: 420, text: "Заметка", color: "", z: 1000 })); };

/* ---------- panels ---------- */
const field = (label, input) => el("label", { className: "f" }, label, input), tick = (label, on, f) => el("label", { className: "f c" }, el("input", { type: "checkbox", checked: !!on, onchange: e => f(e.target.checked) }), label);
const number = (v, f, min = -9999, max = 9999) => el("input", { type: "number", value: v, min, max, onchange: e => { const n = Number(e.target.value); if (e.target.value !== "" && Number.isFinite(n)) f(Math.min(max, Math.max(min, n))); } });
let shown = "";
function panels() {
  const slides = []; for (let i = 0; i < N; i++) { const id = "slide" + (i + 1), s = items.get(id); if (!s) return; const left = list(items).filter(it => it.t === "text" && slideOf(it) === i).reduce((a, it) => a + gaps(it.text), 0); slides.push([id, s, i, left]); }
  const sig = JSON.stringify(slides.map(([, s, , l]) => [s.name, s.out, l])); if (sig !== shown) { shown = sig; $("slides").replaceChildren(...slides.map(([id, s, i, left]) => el("div", { className: "s" + (s.out ? "" : " off") }, el("button", { onclick: () => fit(i, 1), ondblclick: () => { const v = prompt("Название слайда", s.name); if (v?.trim()) change([id], () => ({ name: v.trim().slice(0, 60) })); }, title: "Двойной клик: переименовать" }, `${i + 1} ${s.name}`, ...(left ? [el("small", { textContent: `Заглушек: ${left}` })] : [])), el("input", { type: "checkbox", checked: s.out, ariaLabel: `Слайд ${i + 1} в экспорт`, onchange: e => change([id], () => ({ out: e.target.checked })) })))); frames(); }
  $("undo").disabled = !done.length; $("redo").disabled = !undone.length; const P = $("props"); if (P.contains(document.activeElement) && document.activeElement.matches("input:not([type=checkbox]), select")) return;
  const ids = picked(); if (!ids.length) { const locked = list(items).filter(it => it.lock); return P.replaceChildren(el("h2", { textContent: "Как работать" }), el("p", { className: "hint", textContent: "Двойной клик по тексту, чтобы править. Шары и картинки двигаются мышкой, углы меняют размер." }), el("p", { className: "hint", textContent: "Холст двигается за пустое место, масштаб меняется щипком или Cmd и колёсиком." }), el("p", { className: "hint", textContent: "Тонкие линии показывают, где панорама делится на слайды." }), ...(locked.length ? [el("div", { className: "row" }, el("button", { textContent: `Разблокировать всё (${locked.length})`, onclick: () => change(locked.map(i => i.id), () => ({ lock: false })) }))] : [])); }
  const a = items.get(ids[0]), one = t => ids.every(i => items.get(i).t === t), set = s => change(ids, () => s), kids = [el("h2", { textContent: ids.length > 1 ? `Выбрано: ${ids.length}` : { text: "Текст", ball: "Шар", img: "Картинка", note: "Заметка" }[a.t] })];
  if (one("text")) kids.push(field("Шрифт", el("select", { onchange: e => set({ font: e.target.value }) }, ...Object.entries(FONTS).map(([v, [t]]) => el("option", { value: v, textContent: t, selected: (a.font || "sans") === v })))), el("div", { className: "two" }, field("Размер", number(a.size, size => set({ size }), 8, 600)), field("Жирность", el("select", { onchange: e => set({ weight: +e.target.value }) }, ...[[300, "Тонкая"], [400, "Обычная"], [500, "Средняя"], [600, "Жирная"]].map(([v, t]) => el("option", { value: v, textContent: t, selected: a.weight === v }))))),
    el("div", { className: "two" }, field("Выравнивание", el("select", { onchange: e => set({ align: e.target.value }) }, ...[["left", "Слева"], ["center", "По центру"], ["right", "Справа"]].map(([v, t]) => el("option", { value: v, textContent: t, selected: (a.align || "left") === v })))), field("Цвет", el("input", { type: "color", value: a.color, onchange: e => set({ color: e.target.value }) }))),
    el("div", { className: "row" }, el("button", { textContent: "Белый", onclick: () => set({ color: "#ffffff" }) }), el("button", { textContent: "Чёрный", onclick: () => set({ color: "#000000" }) })));
  if (one("ball")) kids.push(el("div", { className: "row" }, ...Object.entries(BALLS).map(([c, name]) => { const b = el("button", { className: "dot", title: name, ariaLabel: name, ariaPressed: String(a.c === c), onclick: () => set({ c }) }); b.style.backgroundImage = `url(${art(`ball-${c}.webp`)})`; return b; })),
    el("div", { className: "two" }, field("Радиус", number(a.r, r => set({ r }), 10, 600)), field("Наклон", number(a.a || 0, v => set({ a: v }), -180, 180))), tick("Снег на шаре", a.snow, snow => set({ snow })), tick("Нить сверху", a.thread, t => set({ thread: t })));
  if (one("note")) kids.push(el("div", { className: "row" }, ...[["", "Обычная"], ["warn", "Ждёт"], ["fail", "Не хватает"]].map(([c, t]) => el("button", { textContent: t, onclick: () => set({ color: c }) }))));
  if (!one("note")) kids.push(field("Прозрачность", el("input", { type: "range", min: .1, max: 1, step: .05, value: a.o ?? 1, onchange: e => set({ o: +e.target.value }) })));
  const tops = list(items).filter(i => i.t !== "note" && i.t !== "slide" && i.z > THREAD_Z).map(i => i.z);
  kids.push(el("div", { className: "row" }, el("button", { textContent: "Копия", onclick: copy }), ...(one("note") ? [] : [el("button", { textContent: "Выше всех", onclick: () => set({ z: Math.min(900, Math.max(...tops) + 1) }) }), el("button", { textContent: "Ниже всех", onclick: () => set({ z: Math.max(THREAD_Z + 1, Math.min(...tops) - 1) }) })]), el("button", { textContent: a.lock ? "Разблокировать" : "Закрепить", onclick: () => { set({ lock: !a.lock }); } }), el("button", { textContent: "Удалить", onclick: () => change(ids, () => ({ gone: true })) })));
  if (a.by) kids.push(el("p", { className: "hint", textContent: `Последняя правка: ${a.by}` })); P.replaceChildren(...kids);
}
const crowd = () => { $("people").replaceChildren(...people.map(p => el("span", { textContent: p.name || "Гость", style: `background:${tint(p.id)}` }))); frames(); };

/* ---------- the bar ---------- */
$("undo").onclick = () => travel(done, undone, 1); $("redo").onclick = () => travel(undone, done, 2); $("in").onclick = () => zoom(1.25); $("out").onclick = () => zoom(.8); $("pct").onclick = () => fit();
$("link").onclick = async () => { const url = location.origin + "/" + (key ? "#key=" + encodeURIComponent(key) : ""); try { await navigator.clipboard.writeText(url); $("link").textContent = "Скопировано"; } catch { prompt("Ссылка на холст", url); } setTimeout(() => $("link").textContent = "Ссылка", 1800); };
$("export").onclick = e => { e.stopPropagation(); $("menu").classList.toggle("on"); }; addEventListener("click", () => $("menu").classList.remove("on"));
$("menu").onclick = async e => {
  const kind = e.target.dataset.kind; if (!kind) return; stopEdit(); const use = [...Array(N).keys()].filter(i => items.get("slide" + (i + 1)).out); if (!use.length) return alert("Отметьте хотя бы один слайд в списке слева.");
  const bad = use.filter(i => list(items).some(it => it.t === "text" && slideOf(it) === i && gaps(it.text))).map(i => i + 1); if (bad.length && !confirm(`На слайдах ${bad.join(", ")} остались заглушки в кавычках «». Всё равно скачать черновик?`)) return;
  const b = $("export"); b.disabled = true; try { const { exportSlides } = await import("./export.js"); await exportSlides(items, use, kind, (i, n) => b.textContent = `Слайд ${i} из ${n}`); } catch (err) { console.error(err); alert("Не получилось собрать файл. Обновите страницу и попробуйте ещё раз."); } b.disabled = false; b.textContent = "Экспорт";
};
function hello(locked) { const d = $("hello"); if (d.open) return; $("keyF").hidden = !locked; $("helloT").textContent = locked ? "Нужен ключ" : "Как вас зовут?"; $("helloP").textContent = locked ? "Откройте холст по полной ссылке или вставьте ключ, который вам прислали." : "Имя увидят те, кто сейчас работает на холсте."; $("name").value = me.name; d.onclose = () => { me.name = $("name").value.trim(); keep.set("canvas-name", me.name); if (locked && $("key").value.trim()) { key = $("key").value.trim(); keep.set("canvas-key", key); } soon(0); }; d.showModal(); }
addEventListener("hashchange", () => { fromHash(); soon(0); });
window.canvas = { items, sel, cam: () => cam }; // for checking from the console
look(); panels(); if (!me.name) hello(); sync();
