import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchStocks } from "../api";

const SECTORS = ["", "Tech", "Finance", "Healthcare", "Energy", "Consumer"];

/** Stock market list with pagination, 4 filters and sorting. */
export default function MarketPage() {
  const [filters, setFilters] = useState({
    page: 1,
    limit: 8,
    sector: "",
    price_min: "",
    price_max: "",
    search: "",
    sort: "symbol",
    order: "asc",
  });
  const [data, setData] = useState({ items: [], total: 0, page: 1, limit: 8 });
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    fetchStocks(filters)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [filters]);

  const update = (patch) => setFilters((f) => ({ ...f, page: 1, ...patch }));
  const totalPages = Math.max(1, Math.ceil(data.total / data.limit));

  return (
    <section>
      <h1>Market</h1>

      <div className="spa-filters">
        <input
          className="form-control"
          placeholder="Suche (Symbol/Firma)"
          value={filters.search}
          onChange={(e) => update({ search: e.target.value })}
        />
        <select
          className="form-select"
          aria-label="Sektor"
          value={filters.sector}
          onChange={(e) => update({ sector: e.target.value })}
        >
          {SECTORS.map((s) => (
            <option key={s || "all"} value={s}>{s || "Alle Sektoren"}</option>
          ))}
        </select>
        <input
          className="form-control"
          type="number"
          min="0"
          placeholder="Min $"
          value={filters.price_min}
          onChange={(e) => update({ price_min: e.target.value })}
        />
        <input
          className="form-control"
          type="number"
          min="0"
          placeholder="Max $"
          value={filters.price_max}
          onChange={(e) => update({ price_max: e.target.value })}
        />
        <select
          className="form-select"
          aria-label="Sortierung"
          value={filters.sort}
          onChange={(e) => update({ sort: e.target.value })}
        >
          <option value="symbol">Symbol</option>
          <option value="company">Firma</option>
          <option value="sector">Sektor</option>
          <option value="price">Preis</option>
        </select>
        <select
          className="form-select"
          aria-label="Reihenfolge"
          value={filters.order}
          onChange={(e) => update({ order: e.target.value })}
        >
          <option value="asc">Aufsteigend</option>
          <option value="desc">Absteigend</option>
        </select>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="table-responsive">
        <table className="table">
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Unternehmen</th>
              <th>Sektor</th>
              <th className="text-end">Kurs ($)</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.items.map((s) => (
              <tr key={s.id}>
                <td className="fw-bold">{s.symbol}</td>
                <td>{s.company}</td>
                <td>{s.sector}</td>
                <td className="text-end">{s.price.toFixed(2)}</td>
                <td className="text-end">
                  <Link className="btn btn-secondary" to={`/stocks/${s.id}`}>Details</Link>
                </td>
              </tr>
            ))}
            {data.items.length === 0 && (
              <tr><td colSpan="5" className="text-muted">Keine Aktien gefunden.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="spa-pager">
        <button
          className="btn btn-secondary"
          disabled={filters.page <= 1}
          onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
        >
          Zurück
        </button>
        <span className="text-muted">Seite {data.page} / {totalPages} ({data.total} Treffer)</span>
        <button
          className="btn btn-secondary"
          disabled={filters.page >= totalPages}
          onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
        >
          Weiter
        </button>
      </div>
    </section>
  );
}
