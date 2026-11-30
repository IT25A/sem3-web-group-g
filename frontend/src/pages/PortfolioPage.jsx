import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchPortfolio } from "../api";

/** Protected portfolio view showing cash, depot totals and current holdings. */
export default function PortfolioPage() {
  const [portfolio, setPortfolio] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchPortfolio()
      .then(setPortfolio)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!portfolio) return <p className="text-muted">Lade Portfolio...</p>;

  return (
    <section>
      <h1>Stocks Portfolio</h1>

      <div className="spa-grid mt-3">
        <div className="spa-card">
          <div className="text-muted">Cash</div>
          <div className="fw-bold">${portfolio.cash.toFixed(2)}</div>
        </div>
        <div className="spa-card">
          <div className="text-muted">Aktienwert</div>
          <div className="fw-bold">${portfolio.total_holdings_value.toFixed(2)}</div>
        </div>
        <div className="spa-card">
          <div className="text-muted">Gesamtdepot</div>
          <div className="fw-bold">${portfolio.total_depot.toFixed(2)}</div>
        </div>
      </div>

      <div className="table-responsive">
        <table className="table">
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Unternehmen</th>
              <th className="text-end">Stück</th>
              <th className="text-end">Ø Kaufkurs ($)</th>
              <th className="text-end">Aktuell ($)</th>
              <th className="text-end">Wert ($)</th>
            </tr>
          </thead>
          <tbody>
            {portfolio.holdings.map((h) => (
              <tr key={h.stock_id}>
                <td className="fw-bold">
                  <Link to={`/stocks/${h.stock_id}`}>{h.symbol}</Link>
                </td>
                <td>{h.company}</td>
                <td className="text-end">{h.shares}</td>
                <td className="text-end">{h.avg_price.toFixed(2)}</td>
                <td className="text-end">{h.price.toFixed(2)}</td>
                <td className="text-end">{h.value.toFixed(2)}</td>
              </tr>
            ))}
            {portfolio.holdings.length === 0 && (
              <tr><td colSpan="6" className="text-muted">Noch keine Aktien im Depot.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="spa-actions">
        <Link className="btn btn-primary" to="/trade">Aktien handeln</Link>
        <Link className="btn btn-secondary" to="/transactions">Transaktionen</Link>
      </div>
    </section>
  );
}
