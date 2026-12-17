// bun dev.ts → http://localhost:4321, the same page and endpoint Vercel serves
import { POST } from "./api/sync";
const server = Bun.serve({
  port: Number(process.env.PORT ?? 4321),
  async fetch(req) {
    const { pathname } = new URL(req.url);
    if (pathname === "/api/sync") return req.method === "POST" ? POST(req) : new Response("Method not allowed", { status: 405 });
    const file = Bun.file(new URL("./public" + (pathname === "/" ? "/index.html" : pathname), import.meta.url).pathname);
    return (await file.exists()) && file.type && !pathname.includes("..") ? new Response(file, { headers: { "cache-control": "no-cache" } }) : new Response("Not found", { status: 404 });
  },
});
console.log(`Canvas on http://localhost:${server.port}`);
