# web-guru

Teacher web app (React + Vite + Tailwind) for the MAN 3 Merangin exam system.

## Commands
- `npm install`
- `npm run dev` - dev server; needs the backend on `localhost:3000` (Vite proxies `/api` to it). App is served under `/guru/`.
- `npm test` - Vitest (jsdom), `npm run lint`
- `npm run build` - outputs `dist/`, served by Caddy at `/guru/*` (SPA fallback to `index.html`); everything else is proxied to the backend.

API contract: `backend/docs/guru-api.md`.
