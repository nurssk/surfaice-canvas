# surfaice-canvas

A shared canvas for the Surfaice year-end carousel: seven slides as one panorama, edited by several people at once, exported to a PDF for LinkedIn.

- `bun install`, then `bun dev.ts`: http://localhost:4321. The local board is `.data/board.json`.
- `public/`: the editor (`app.js`), what both the editor and the export draw (`world.js`), PDF and PNG (`export.js`), pictures (`art/`).
- `api/sync.ts`: the only endpoint. It takes a person's edits, merges them field by field, returns what others changed. `api/_seed.ts`: the first state of the board.
- `bun test` checks merging. `bun e2e.ts` runs two people in real browsers (`bunx playwright install chromium` once, then see the line at its top).

## Deployed

Vercel needs a private Blob store connected to the project (`BLOB_READ_WRITE_TOKEN`) and `CANVAS_KEY`, a long random string.
People open `https://<host>/#key=<CANVAS_KEY>`; without the key the endpoint answers 401. To shut everyone out, change the key.
Once an hour, when there are edits, the previous board is copied to `canvas/backup/` in the store.

To carry the local board over: `CANVAS_KEY=… bun send-board.ts https://<host>`.

Words in «guillemets» are placeholders, the export warns about them. The board's real words are not in this repository: keep it that way, customer figures are not public.
