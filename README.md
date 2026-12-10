# web-guru

Teacher web app (React + Vite + Tailwind) for the MAN 3 Merangin exam system.

## Commands
- `npm install`
- `npm run dev` - dev server; Vite proxies `/api` to `API_PROXY_TARGET` (default `http://localhost:3000`; override in `.env.local`, see `.env.example`). App is served under `/guru/`.
- Staging and production builds need no env: `npm run build` output calls `/api` on its own origin.
- `npm test` - Vitest (jsdom), `npm run lint`
- `npm run build` - outputs `dist/`, served by Caddy at `/guru/*` (SPA fallback to `index.html`); everything else is proxied to the backend.

API contract: `backend/docs/guru-api.md`.
