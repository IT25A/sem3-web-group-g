import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchStocks } from "../api";

/** Landing page with a short intro and the top 5 stocks from the API. */
export default function HomePage({ user }) {
  const [stocks, setStocks] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchStocks({ limit: 5, sort: "price", order: "desc" })
      .then((data) => setStocks(data.items))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <h1>Cashpoor Broker</h1>
      <p className="text-muted mb-4">
        Virtuelles Aktien-Trading mit $10.000 Startkapital. Kurse durchsuchen, Watchlist pflegen und Depot verwalten.
      </p>

      <div className="spa-actions mb-4">
        <Link className="btn btn-primary" to="/market">Zum Markt</Link>
        <Link className="btn btn-secondary" to="/watchlist">Watchlist</Link>
        {user ? (
          <Link className="btn btn-outline-primary" to="/portfolio">Mein Portfolio</Link>
        ) : (
          <Link className="btn btn-outline-primary" to="/register">Kostenlos registrieren</Link>
        )}
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <h2 className="mb-3">Top-Aktien</h2>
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
            {stocks.map((s) => (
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
          </tbody>
        </table>
      </div>
    </section>
  );
}
