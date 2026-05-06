# AGENTS

## Dev commands (npm)
- Install deps: `npm ci` (repo uses `package-lock.json`)
- Dev server: `npm run dev`
- Lint (fails on warnings): `npm run lint` (`--max-warnings 0`)
- Build + typecheck: `npm run build` (runs `tsc` then `vite build`)
- Preview build: `npm run preview`
- No test runner configured (no `test` script)

## Entrypoints / routing
- SPA entry: `index.html` -> `src/main.tsx` -> `src/App.tsx`
- App routes live in `src/App.tsx` (`react-router-dom` nested routes under `/dashboard`)
- Dashboard layout is `src/Pages/Dashboard/Dashboard.tsx` (renders `<Outlet />`)
- Default `/dashboard` redirect depends on `user.role` parsed from storage in `src/App.tsx`

## Auth + API base URL
- API base URL is `import.meta.env.VITE_API_URL` (Vite env vars must be prefixed `VITE_`)
- Auth state is stored as `token` + `user` in either `localStorage` or `sessionStorage` (see `src/Pages/Login/FormLogin.tsx`)
- Most API calls expect `Authorization: Bearer <token>` (see `src/Components/Navbar/Navbar.tsx` + dashboard sections)
- `.env` is gitignored; local dev currently uses `VITE_API_URL=http://localhost:3000`

## Tooling / quirks
- TypeScript is in bundler mode and allows TS extension imports (e.g. `import App from './App.tsx'` in `src/main.tsx`)
- CSS variables/base styles are defined in page CSS (not `src/index.css`, which is currently empty)
- Deploy routing relies on `vercel.json` SPA rewrite (all paths -> `/index.html`)
- Keep import path casing consistent with on-disk paths (Vercel/Linux builds are case-sensitive; e.g. `src/Pages/...`)
