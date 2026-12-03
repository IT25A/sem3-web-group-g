# Frontend Documentation (`/frontend`)

React + Vite SPA on `http://localhost:5173`, using the Cashpoor CSS theme (`cashpoor.css` + Dark/Light Mode via `data-theme` and `localStorage` key `cashpoor-theme`).

## Structure

- `src/api.js` – `fetch()` wrapper with automatic Bearer token (`cashpoor-token`)
- `src/watchlist.js` – `localStorage` CRUD (`cashpoor-watchlist`)
- `src/components/Navbar.jsx` – responsive navbar, mobile menu & theme toggle
- `src/pages/*` – 9 client-side routes
- `src/styles/cashpoor.css` & `spa-extras.css` – design from `origin/main` + minimal SPA layout helpers

## 9 Routes

| Route             | Auth | Purpose & Backend Endpoint                                                                   |
| ----------------- | ---- | -------------------------------------------------------------------------------------------- |
| `/`             | –   | Intro & top 5 stocks (`GET /api/stocks?limit=5`)                                           |
| `/market`       | –   | Pagination, 4 filters & sorting (`GET /api/stocks`)                                        |
| `/stocks/:id`   | –   | Stock details, Trade & Watchlist buttons (`GET /api/stocks/<id>`)                          |
| `/portfolio`    | ✔   | Cash, depot totals & holdings (`GET /api/portfolio`)                                       |
| `/trade`        | ✔   | 4-field form (`stock_id`, `side`, `shares`, `note`) (`POST /api/portfolio/trades`) |
| `/transactions` | ✔   | History, inline note edit (`PATCH`) & reversal (`DELETE`)                                |
| `/watchlist`    | –   | Full `localStorage` CRUD + live prices (`GET /api/stocks`)                               |
| `/login`        | –   | Login & token storage (`POST /api/auth/login`)                                             |
| `/register`     | –   | 3-field registration (`POST /api/auth/register`)                                           |

## Run & Test

```bash
cd frontend
npm install
npm run dev                     # Dev mode: http://localhost:5173 (proxies /api -> :5000)
npm run build                   # Demo/single-port mode: served by Flask at http://localhost:5000
npm run test:coverage           # Vitest unit tests + coverage
```
