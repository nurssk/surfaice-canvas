# surfaice-canvas

A shared canvas for the Surfaice year-end carousel: seven slides as one panorama, edited by several people at once, exported to a PDF for LinkedIn.

- `bun install`, then `bun dev.ts`: http://localhost:4321. The local board is `.data/board.json`.
- `public/`: the editor (`app.js`), what both the editor and the export draw (`world.js`), PDF and PNG (`export.js`), pictures (`art/`).
- `api/sync.ts`: the only endpoint. It takes a person's edits, merges them field by field, returns what others changed. `api/_board.ts`: merging and storage. `api/_seed.ts`: the first state of the board.
- `bun test` checks merging. `bun e2e.ts` runs two people in real browsers (`bunx playwright install chromium` once, then see the line at its top).

## Deployed

Vercel needs a Postgres database connected to the project (`DATABASE_URL`; Neon from the Marketplace, free plan) and `CANVAS_KEY`, a long random string. Not Vercel Blob: its free plan stops at 2,000 writes a month, and every drag is several.
People open `https://<host>/#key=<CANVAS_KEY>`; without the key the endpoint answers 401. To shut everyone out, change the key.
Once an hour, when there are edits, the previous board is kept in the table `canvas_backup`.

To carry the local board over: `CANVAS_KEY=… bun send-board.ts https://<host>`.

Words in «guillemets» are placeholders, the export warns about them. The board's real words are not in this repository: keep it that way, customer figures are not public.
