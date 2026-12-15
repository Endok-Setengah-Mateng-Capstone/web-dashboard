# web-guru

Teacher web app (React + Vite + Tailwind) for the MAN 3 Merangin exam system.

## Commands
- `npm install`
- `npm run dev` - dev server; Vite proxies `/api` to `API_PROXY_TARGET` (default `http://localhost:3000`; override in `.env.local`, see `.env.example`). App is served under `/guru/`.
- Staging and production builds need no env: `npm run build` output calls `/api` on its own origin.
- `npm test` - Vitest (jsdom), `npm run lint`
- `npm run build` - outputs `dist/`, served by Caddy at `/guru/*` (SPA fallback to `index.html`); everything else is proxied to the backend.

API contract: `backend/docs/guru-api.md`.

## Deploy (Docker + Nginx Proxy Manager)
1. Find NPM's network: `docker network ls`.
2. `NPM_NETWORK=<network> docker compose up -d --build` - builds the app and serves it with nginx at `/guru/` inside container `guru-web` (no published port).
3. In the NPM proxy host that forwards to the backend (`:3000`), add to the **Advanced** tab:
   ```nginx
   location /guru/ { proxy_pass http://guru-web:80; proxy_set_header Host $host; }
   location = /guru { return 301 /guru/; }
   ```
4. Over plain HTTP the backend needs `COOKIE_SECURE=false`, otherwise login fails. Prefer a domain + NPM SSL certificate and keep `COOKIE_SECURE=true`.

Update: `git pull && docker compose up -d --build`.
