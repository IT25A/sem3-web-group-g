import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchStock } from "../api";
import { addWatchlistItem, getWatchlist } from "../watchlist";

/** Single stock detail view with quick actions to trade or add to watchlist. */
export default function StockDetailPage() {
  const { id } = useParams();
  const [stock, setStock] = useState(null);
  const [watched, setWatched] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    fetchStock(id)
      .then((s) => {
        setStock(s);
        setWatched(getWatchlist().some((w) => w.stock_id === s.id));
      })
      .catch((err) => setError(err.message));
  }, [id]);

  function handleWatch() {
    if (!stock) return;
    addWatchlistItem({ stock_id: stock.id, symbol: stock.symbol, company: stock.company });
    setWatched(true);
  }

  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!stock) return <p className="text-muted">Lade Aktie...</p>;

  return (
    <section className="spa-card" style={{ maxWidth: 560, margin: "0 auto" }}>
      <span className="spa-badge mb-2">{stock.sector}</span>
      <h1>{stock.symbol} – {stock.company}</h1>
      <p className="fw-bold" style={{ fontSize: "1.5rem" }}>${stock.price.toFixed(2)}</p>
      <p className="text-muted">{stock.description}</p>

      <div className="spa-actions">
        <Link className="btn btn-primary" to={`/trade?stock_id=${stock.id}`}>Handeln</Link>
        <button className="btn btn-secondary" onClick={handleWatch} disabled={watched}>
          {watched ? "Auf Watchlist ✓" : "Auf Watchlist"}
        </button>
        <Link className="btn btn-outline-primary" to="/market">Zurück zum Markt</Link>
      </div>
    </section>
  );
}
