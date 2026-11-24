import os
import tempfile

import pytest

os.environ["CASHPOOR_DB"] = os.path.join(tempfile.mkdtemp(), "test.db")  # before importing app
from app import app, serializer  # noqa: E402


@pytest.fixture(scope="module")
def client():
    return app.test_client()


@pytest.fixture(scope="module")
def auth(client):
    """Register + login once; return the Authorization header."""
    body = {"username": "anna", "password": "pw", "confirmation": "pw"}
    assert client.post("/api/auth/register", json=body).status_code == 201
    token = client.post("/api/auth/login", json=body).json["token"]
    return {"Authorization": f"Bearer {token}"}


def trade(client, auth, side, shares, stock_id=1):
    return client.post("/api/portfolio/trades", headers=auth,
                       json={"stock_id": stock_id, "side": side, "shares": shares, "note": "t"})


def test_register_errors(client, auth):
    assert client.post("/api/auth/register", json={"username": "anna", "password": "x", "confirmation": "x"}).status_code == 409
    assert client.post("/api/auth/register", json={"username": "b", "password": "x", "confirmation": "y"}).status_code == 400


def test_login_wrong_password(client, auth):
    assert client.post("/api/auth/login", json={"username": "anna", "password": "no"}).status_code == 401


def test_stocks_list_filter_and_detail(client):
    r = client.get("/api/stocks?sector=tech&limit=2&sort=price&order=desc").json
    assert r["total"] == 5 and len(r["items"]) == 2
    assert "sector=tech" in r["_links"]["next"] and "page=2" in r["_links"]["next"]  # filters kept
    assert client.get("/api/stocks?page=x").status_code == 400
    assert client.get("/api/stocks?search=apple").json["total"] == 1
    assert client.get("/api/stocks/1").json["symbol"] == "AAPL"
    assert client.get("/api/stocks/9999").status_code == 404


def test_protected_routes_need_token(client):
    assert client.get("/api/portfolio").status_code == 401
    assert client.delete("/api/portfolio/trades/1").status_code == 401
    token = serializer.dumps(1)
    assert client.get("/api/portfolio", headers={"Authorization": token}).status_code == 401  # no "Bearer "


def test_token_of_deleted_user(client):
    ghost = {"Authorization": "Bearer " + serializer.dumps(9999)}  # valid signature, no such user
    assert client.get("/api/portfolio", headers=ghost).status_code == 401
    assert trade(client, ghost, "BUY", 1).status_code == 401


def test_buy_sell_and_portfolio(client, auth):
    assert trade(client, auth, "BUY", 10).status_code == 201
    assert trade(client, auth, "SELL", 4).status_code == 201
    p = client.get("/api/portfolio", headers=auth).json
    assert p["holdings"][0]["shares"] == 6 and len(p["transactions"]) == 2
    assert p["total_depot"] == pytest.approx(10000.0)


def test_trade_validation(client, auth):
    assert trade(client, auth, "BUY", 100000).status_code == 400   # not enough cash
    assert trade(client, auth, "SELL", 999).status_code == 400     # not enough shares
    assert trade(client, auth, "HOLD", 1).status_code == 400
    assert trade(client, auth, "BUY", 1, stock_id=9999).status_code == 404


def test_patch_note(client, auth):
    tid = client.get("/api/portfolio", headers=auth).json["transactions"][0]["id"]
    assert client.patch(f"/api/portfolio/trades/{tid}", headers=auth, json={"note": "neu"}).json["note"] == "neu"
    assert client.patch("/api/portfolio/trades/9999", headers=auth, json={"note": "x"}).status_code == 404


def test_delete_reverses_trades(client, auth):
    trades = client.get("/api/portfolio", headers=auth).json["transactions"]
    buy, sell = [t for t in trades if t["side"] == "BUY"][0], [t for t in trades if t["side"] == "SELL"][0]
    assert client.delete(f"/api/portfolio/trades/{buy['id']}", headers=auth).status_code == 400  # shares sold
    assert client.delete(f"/api/portfolio/trades/{sell['id']}", headers=auth).status_code == 200
    assert client.delete(f"/api/portfolio/trades/{buy['id']}", headers=auth).status_code == 200
    p = client.get("/api/portfolio", headers=auth).json
    assert p["cash"] == pytest.approx(10000.0) and p["holdings"] == [] and p["transactions"] == []
    assert client.delete(f"/api/portfolio/trades/{buy['id']}", headers=auth).status_code == 404
