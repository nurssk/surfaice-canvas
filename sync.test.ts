import { expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
process.env.CANVAS_DIR = mkdtempSync("/tmp/canvas-test-"); delete process.env.BLOB_READ_WRITE_TOKEN; delete process.env.CANVAS_KEY;
const { POST } = await import("./api/sync");
const call = async (body: object, key = "") => { const r = await POST(new Request("http://x/api/sync", { method: "POST", headers: { "x-canvas-key": key }, body: JSON.stringify(body) })); return { status: r.status, ...(await r.json()) as any }; };
test("starts from the draft and returns only what changed", async () => {
  const a = await call({ since: 0 }); expect(a.items.cover.text).toContain("What our"); expect((await call({ since: a.rev })).items).toEqual({});
});
test("twenty people saving at once lose nothing, and different fields of one thing both survive", async () => {
  await Promise.all(Array.from({ length: 20 }, (_, i) => call({ ops: [{ id: "new-" + i, set: { t: "note", text: "n" + i } }, { id: "cover", set: { ["f" + i]: i } }] })));
  const { items } = await call({ since: 0 }); for (let i = 0; i < 20; i++) { expect(items["new-" + i].text).toBe("n" + i); expect(items.cover["f" + i]).toBe(i); } expect(items.cover.text).toContain("What our");
});
test("bad input and a wrong key are refused", async () => {
  expect((await call({ ops: [{ id: "__proto__", set: {} }] })).status).toBe(400); expect((await call({ ops: [{ id: "a b", set: {} }] })).status).toBe(400);
  process.env.CANVAS_KEY = "right"; expect((await call({ since: 0 }, "wrong")).status).toBe(401); expect((await call({ since: 0 }, "right")).status).toBe(200); delete process.env.CANVAS_KEY;
});
