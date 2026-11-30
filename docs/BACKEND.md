# Backend Documentation (`/backend`)

Minimal Flask + SQLite REST API (Level 3 with `_links`, JSON only, CORS for `http://localhost:5173`).

## Structure
- `app.py` – 8 routes, Bearer token auth (`itsdangerous`, 24 h), password hashing (`werkzeug`)
- `db.py` – SQLite connection per request (`flask.g`), auto-init + seed (25 stocks, 5 sectors)
- `schema.sql` – 4 tables: `users`, `stocks`, `holdings`, `transactions`
- `test_api.py` – `pytest` suite (96 % coverage)

## Endpoints
Protected routes require `Authorization: Bearer <token>`. Errors always return `{"error": "..."}`.

| Method & Path | Auth | Request / Query | Status |
|---|---|---|---|
| `POST /api/auth/register` | – | `{username, password, confirmation}` | 201, 400, 409 |
| `POST /api/auth/login` | – | `{username, password}` → `{token, user}` | 200, 401 |
| `GET /api/stocks` | – | `?page&limit&sector&price_min&price_max&search&sort&order` | 200, 400 |
| `GET /api/stocks/<id>` | – | Stock details | 200, 404 |
| `GET /api/portfolio` | ✔ | Returns `cash`, `total_holdings_value`, `total_depot`, `holdings`, `transactions` | 200, 401 |
| `POST /api/portfolio/trades` | ✔ | `{stock_id, side, shares, note}` (atomic SQL transaction) | 201, 400, 404 |
| `PATCH /api/portfolio/trades/<id>` | ✔ | `{note}` – update note of own trade | 200, 404 |
| `DELETE /api/portfolio/trades/<id>` | ✔ | Reverses cash & holdings atomically (`400` if impossible) | 200, 400, 404 |

## Run & Test
```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python app.py                   # http://localhost:5000
pytest --cov=.                  # tests + coverage
```
