import os
import sqlite3

from flask import g

DB_PATH = os.environ.get("CASHPOOR_DB", os.path.join(os.path.dirname(__file__), "cashpoor_api.db"))
SCHEMA = os.path.join(os.path.dirname(__file__), "schema.sql")

# (symbol, company, sector, price, description)
STOCKS = [
    ("AAPL", "Apple Inc.", "Tech", 189.50, "Consumer electronics, software and services."),
    ("MSFT", "Microsoft Corp.", "Tech", 415.20, "Cloud computing, Windows and Office."),
    ("GOOGL", "Alphabet Inc.", "Tech", 175.30, "Search, advertising and cloud."),
    ("NVDA", "NVIDIA Corp.", "Tech", 875.40, "GPUs for gaming and AI."),
    ("META", "Meta Platforms", "Tech", 505.10, "Social networks and VR."),
    ("JPM", "JPMorgan Chase", "Finance", 198.70, "Largest US bank by assets."),
    ("BAC", "Bank of America", "Finance", 37.80, "Retail and investment banking."),
    ("GS", "Goldman Sachs", "Finance", 455.60, "Investment banking and trading."),
    ("V", "Visa Inc.", "Finance", 280.90, "Global payments network."),
    ("MA", "Mastercard", "Finance", 470.30, "Global payments network."),
    ("JNJ", "Johnson & Johnson", "Healthcare", 152.40, "Pharmaceuticals and medical devices."),
    ("PFE", "Pfizer Inc.", "Healthcare", 28.60, "Drugs and vaccines."),
    ("UNH", "UnitedHealth Group", "Healthcare", 492.80, "Health insurance and services."),
    ("MRK", "Merck & Co.", "Healthcare", 128.90, "Pharmaceuticals and vaccines."),
    ("ABBV", "AbbVie Inc.", "Healthcare", 171.20, "Biopharmaceutical company."),
    ("XOM", "Exxon Mobil", "Energy", 118.50, "Oil and gas major."),
    ("CVX", "Chevron Corp.", "Energy", 160.30, "Integrated energy company."),
    ("COP", "ConocoPhillips", "Energy", 119.70, "Oil and gas exploration."),
    ("NEE", "NextEra Energy", "Energy", 64.10, "Renewable and utility power."),
    ("SLB", "Schlumberger", "Energy", 49.80, "Oilfield services."),
    ("AMZN", "Amazon.com", "Consumer", 183.60, "E-commerce and cloud."),
    ("KO", "Coca-Cola Co.", "Consumer", 61.40, "Beverages."),
    ("PG", "Procter & Gamble", "Consumer", 162.80, "Household products."),
    ("MCD", "McDonald's", "Consumer", 268.30, "Fast food chain."),
    ("NKE", "Nike Inc.", "Consumer", 94.20, "Sportswear and footwear."),
]


def connect():
    """Open a SQLite connection with dict-like rows and foreign keys enabled."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def get_db():
    """Return the connection of the current request (opened on first use, reused afterwards)."""
    if "db" not in g:
        g.db = connect()
    return g.db


def close_db(exc=None):
    """Close the request's connection; registered as Flask teardown handler."""
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    """Create tables and seed the stocks if the database is new or empty."""
    conn = connect()
    with conn:  # one transaction: commit on success, rollback on error
        with open(SCHEMA) as f:
            conn.executescript(f.read())
        if conn.execute("SELECT COUNT(*) FROM stocks").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO stocks (symbol, company, sector, price, description) VALUES (?,?,?,?,?)",
                STOCKS,
            )
    conn.close()
