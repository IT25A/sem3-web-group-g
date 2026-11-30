import os
import sqlite3
from functools import wraps
from urllib.parse import urlencode

from flask import Flask, g, jsonify, request, send_from_directory
from flask_cors import CORS
from itsdangerous import BadSignature, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import safe_join

from db import close_db, get_db, init_db

app = Flask(__name__)
app.teardown_appcontext(close_db)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "dev-secret-change-me")
CORS(app, origins=["http://localhost:5173"])
serializer = URLSafeTimedSerializer(app.config["SECRET_KEY"])
TOKEN_MAX_AGE = 24 * 3600  # seconds
DIST_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))
init_db()


def error(message, status):
    """Return a JSON error in the unified format {"error": "..."}."""
    return jsonify({"error": message}), status


def login_required(f):
    """Decorator: require a valid Bearer token of an existing user; stores the id in g.user_id."""
    @wraps(f)
    def wrapper(*args, **kwargs):
        auth = request.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return error("Missing or invalid token", 401)
        try:
            g.user_id = serializer.loads(auth[len("Bearer "):], max_age=TOKEN_MAX_AGE)
        except BadSignature:
            return error("Missing or invalid token", 401)
        if not get_db().execute("SELECT 1 FROM users WHERE id = ?", (g.user_id,)).fetchone():
            return error("user not found", 401)
        return f(*args, **kwargs)
    return wrapper


@app.post("/api/auth/register")
def register():
    """Create a new user from username, password and confirmation."""
    d = request.get_json(silent=True) or {}
    username, password = d.get("username"), d.get("password")
    if not isinstance(username, str) or not isinstance(password, str) or not username.strip() or not password:
        return error("username and password are required", 400)
    username = username.strip()
    if password != d.get("confirmation"):
        return error("password and confirmation do not match", 400)
    db = get_db()
    try:
        with db:
            cur = db.execute("INSERT INTO users (username, password_hash) VALUES (?, ?)",
                             (username, generate_password_hash(password)))
    except sqlite3.IntegrityError:  # username already taken
        return error("username already exists", 409)
    return jsonify({"id": cur.lastrowid, "username": username, "_links": {"login": "/api/auth/login"}}), 201


@app.post("/api/auth/login")
def login():
    """Check credentials and return a token plus the user data."""
    d = request.get_json(silent=True) or {}
    username, password = d.get("username"), d.get("password")
    user = get_db().execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone() if isinstance(username, str) else None
    if not user or not isinstance(password, str) or not check_password_hash(user["password_hash"], password):
        return error("invalid username or password", 401)
    return jsonify({"token": serializer.dumps(user["id"]),
                    "user": {"id": user["id"], "username": user["username"], "cash": user["cash"]},
                    "_links": {"stocks": "/api/stocks", "portfolio": "/api/portfolio"}})


@app.get("/api/stocks")
def list_stocks():
    """List stocks with pagination, filters (sector, price, search) and sorting."""
    a = request.args
    try:
        page, limit = max(int(a.get("page", 1)), 1), min(max(int(a.get("limit", 10)), 1), 100)
        pmin, pmax = a.get("price_min", type=float), a.get("price_max", type=float)
    except ValueError:
        return error("page and limit must be integers", 400)
    where, params = ["1=1"], []
    if a.get("sector"):
        where.append("sector = ? COLLATE NOCASE"); params.append(a["sector"])
    if pmin is not None:
        where.append("price >= ?"); params.append(pmin)
    if pmax is not None:
        where.append("price <= ?"); params.append(pmax)
    if a.get("search"):
        where.append("(symbol LIKE ? OR company LIKE ?)"); params += [f"%{a['search']}%"] * 2
    sort = a.get("sort") if a.get("sort") in ("symbol", "company", "sector", "price") else "symbol"
    order = "DESC" if a.get("order", "").lower() == "desc" else "ASC"
    db, w = get_db(), " AND ".join(where)
    total = db.execute(f"SELECT COUNT(*) FROM stocks WHERE {w}", params).fetchone()[0]
    rows = db.execute(f"SELECT * FROM stocks WHERE {w} ORDER BY {sort} {order} LIMIT ? OFFSET ?",
                      params + [limit, (page - 1) * limit]).fetchall()
    items = [{**r, "_links": {"self": f"/api/stocks/{r['id']}"}} for r in map(dict, rows)]
    def url(p):  # same filters/sorting, other page
        return "/api/stocks?" + urlencode({**a.to_dict(), "page": p, "limit": limit})
    links = {"self": url(page)}
    if page * limit < total:
        links["next"] = url(page + 1)
    return jsonify({"items": items, "page": page, "limit": limit, "total": total, "_links": links})


@app.get("/api/stocks/<int:stock_id>")
def get_stock(stock_id):
    """Return the details of one stock or 404."""
    row = get_db().execute("SELECT * FROM stocks WHERE id = ?", (stock_id,)).fetchone()
    if not row:
        return error("stock not found", 404)
    return jsonify({**dict(row), "_links": {"self": f"/api/stocks/{stock_id}", "stocks": "/api/stocks",
                                      "trade": "/api/portfolio/trades"}})


@app.get("/api/portfolio")
@login_required
def portfolio():
    """Return cash, holdings (with current value), depot total and transactions."""
    db = get_db()
    cash = db.execute("SELECT cash FROM users WHERE id = ?", (g.user_id,)).fetchone()
    holdings = [dict(r) for r in db.execute(
        """SELECT h.stock_id, s.symbol, s.company, h.shares, h.avg_price, s.price,
                  h.shares * s.price AS value
           FROM holdings h JOIN stocks s ON s.id = h.stock_id WHERE h.user_id = ?""", (g.user_id,))]
    trades = [dict(r) for r in db.execute(
        """SELECT t.id, t.stock_id, s.symbol, t.side, t.shares, t.price, t.note, t.created_at
           FROM transactions t JOIN stocks s ON s.id = t.stock_id
           WHERE t.user_id = ? ORDER BY t.id DESC""", (g.user_id,))]
    for t in trades:
        t["_links"] = {"self": f"/api/portfolio/trades/{t['id']}"}  # PATCH note / DELETE
    value = sum(h["value"] for h in holdings)
    return jsonify({"cash": cash["cash"], "total_holdings_value": value,
                    "total_depot": cash["cash"] + value, "holdings": holdings, "transactions": trades,
                    "_links": {"self": "/api/portfolio", "trade": "/api/portfolio/trades"}})


@app.post("/api/portfolio/trades")
@login_required
def create_trade():
    """Buy or sell shares at the current price in one atomic transaction."""
    d = request.get_json(silent=True) or {}
    side, shares = d.get("side"), d.get("shares")
    if side not in ("BUY", "SELL") or not isinstance(shares, int) or isinstance(shares, bool) or shares < 1:
        return error("side must be BUY/SELL and shares a positive integer", 400)
    db = get_db()
    stock = db.execute("SELECT * FROM stocks WHERE id = ?", (d.get("stock_id"),)).fetchone()
    if not stock:
        return error("stock not found", 404)
    with db:
        cash = db.execute("SELECT cash FROM users WHERE id = ?", (g.user_id,)).fetchone()["cash"]
        h = db.execute("SELECT * FROM holdings WHERE user_id = ? AND stock_id = ?",
                       (g.user_id, stock["id"])).fetchone()
        owned, cost = (h["shares"] if h else 0), shares * stock["price"]
        if side == "BUY":
            if cost > cash:
                return error("not enough cash", 400)
            avg = ((h["avg_price"] * owned if h else 0) + cost) / (owned + shares)
            db.execute("""INSERT INTO holdings (user_id, stock_id, shares, avg_price) VALUES (?,?,?,?)
                          ON CONFLICT(user_id, stock_id) DO UPDATE SET shares = ?, avg_price = ?""",
                       (g.user_id, stock["id"], owned + shares, avg, owned + shares, avg))
            db.execute("UPDATE users SET cash = cash - ? WHERE id = ?", (cost, g.user_id))
        else:
            if shares > owned:
                return error("not enough shares", 400)
            if shares == owned:
                db.execute("DELETE FROM holdings WHERE id = ?", (h["id"],))
            else:
                db.execute("UPDATE holdings SET shares = shares - ? WHERE id = ?", (shares, h["id"]))
            db.execute("UPDATE users SET cash = cash + ? WHERE id = ?", (cost, g.user_id))
        note = d.get("note")
        if note is not None and not isinstance(note, str):
            return error("note must be a string", 400)
        cur = db.execute("INSERT INTO transactions (user_id, stock_id, side, shares, price, note) VALUES (?,?,?,?,?,?)",
                         (g.user_id, stock["id"], side, shares, stock["price"], note))
    return jsonify({"id": cur.lastrowid, "side": side, "shares": shares, "price": stock["price"],
                    "_links": {"self": f"/api/portfolio/trades/{cur.lastrowid}", "portfolio": "/api/portfolio"}}), 201


@app.patch("/api/portfolio/trades/<int:trade_id>")
@login_required
def update_trade(trade_id):
    """Update the note of one of the user's own transactions."""
    note = (request.get_json(silent=True) or {}).get("note")
    if note is not None and not isinstance(note, str):
        return error("note must be a string", 400)
    db = get_db()
    with db:
        cur = db.execute("UPDATE transactions SET note = ? WHERE id = ? AND user_id = ?",
                         (note, trade_id, g.user_id))
    return jsonify({"id": trade_id, "note": note}) if cur.rowcount else error("trade not found", 404)


@app.delete("/api/portfolio/trades/<int:trade_id>")
@login_required
def delete_trade(trade_id):
    """Delete an own transaction and reverse its effect on cash and holdings (400 if impossible)."""
    db = get_db()
    with db:
        t = db.execute("SELECT * FROM transactions WHERE id = ? AND user_id = ?", (trade_id, g.user_id)).fetchone()
        if not t:
            return error("trade not found", 404)
        cash = db.execute("SELECT cash FROM users WHERE id = ?", (g.user_id,)).fetchone()["cash"]
        h = db.execute("SELECT * FROM holdings WHERE user_id = ? AND stock_id = ?",
                       (g.user_id, t["stock_id"])).fetchone()
        owned, amount = (h["shares"] if h else 0), t["shares"] * t["price"]
        if t["side"] == "BUY":  # undo purchase: refund cash, remove shares
            if t["shares"] > owned:
                return error("cannot undo: shares were already sold", 400)
            left = owned - t["shares"]
            if left == 0:
                db.execute("DELETE FROM holdings WHERE id = ?", (h["id"],))
            else:
                avg = (h["avg_price"] * owned - amount) / left
                db.execute("UPDATE holdings SET shares = ?, avg_price = ? WHERE id = ?", (left, avg, h["id"]))
            db.execute("UPDATE users SET cash = cash + ? WHERE id = ?", (amount, g.user_id))
        else:  # undo sale: take cash back, restore shares
            if amount > cash:
                return error("cannot undo: not enough cash", 400)
            db.execute("""INSERT INTO holdings (user_id, stock_id, shares, avg_price) VALUES (?,?,?,?)
                          ON CONFLICT(user_id, stock_id) DO UPDATE SET shares = shares + ?""",
                       (g.user_id, t["stock_id"], t["shares"], t["price"], t["shares"]))
            db.execute("UPDATE users SET cash = cash - ? WHERE id = ?", (amount, g.user_id))
        db.execute("DELETE FROM transactions WHERE id = ?", (trade_id,))
    return jsonify({"deleted": trade_id})


@app.get("/", defaults={"path": ""})
@app.get("/<path:path>")
def spa(path):
    """Serve the built React SPA from frontend/dist (fallback to index.html)."""
    if path.startswith("api/"):
        return error("not found", 404)
    full = safe_join(DIST_DIR, path) if path else None
    if full and os.path.isfile(full):
        return send_from_directory(DIST_DIR, path)
    if os.path.isfile(os.path.join(DIST_DIR, "index.html")):
        return send_from_directory(DIST_DIR, "index.html")
    return error("frontend not built (run: cd frontend && npm run build)", 404)


if __name__ == "__main__":
    app.run(port=5000, debug=True)
