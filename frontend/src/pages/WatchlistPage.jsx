import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchStocks } from "../api";
import {
  addWatchlistItem,
  getWatchlist,
  removeWatchlistItem,
  updateWatchlistItem,
} from "../watchlist";

/** Watchlist page with full localStorage CRUD and live prices from the API. */
export default function WatchlistPage() {
  const [stocks, setStocks] = useState([]);
  const [items, setItems] = useState(getWatchlist);
  const [form, setForm] = useState({ stock_id: "", target_price: "", note: "" });
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState({ target_price: "", note: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    fetchStocks({ limit: 100 })
      .then((d) => {
        setStocks(d.items);
        if (d.items[0]) setForm((f) => ({ ...f, stock_id: f.stock_id || String(d.items[0].id) }));
      })
      .catch((err) => setError(err.message));
  }, []);

  const priceById = Object.fromEntries(stocks.map((s) => [s.id, s.price]));

  function handleAdd(e) {
    e.preventDefault();
    const stock = stocks.find((s) => String(s.id) === String(form.stock_id));
    if (!stock) return;
    setItems(addWatchlistItem({
      stock_id: stock.id,
      symbol: stock.symbol,
      company: stock.company,
      target_price: form.target_price,
      note: form.note,
    }));
    setForm((f) => ({ ...f, target_price: "", note: "" }));
  }

  function handleSave(stockId) {
    setItems(updateWatchlistItem(stockId, editForm));
    setEditId(null);
  }

  function handleRemove(stockId) {
    setItems(removeWatchlistItem(stockId));
  }

  return (
    <section>
      <h1>Watchlist</h1>
      <p className="text-muted">Wird lokal im Browser (localStorage) gespeichert.</p>
      {error && <div className="alert alert-danger">{error}</div>}

      <form className="spa-filters mt-3" onSubmit={handleAdd}>
        <select
          className="form-select"
          aria-label="Aktie"
          value={form.stock_id}
          onChange={(e) => setForm({ ...form, stock_id: e.target.value })}
        >
          {stocks.map((s) => (
            <option key={s.id} value={s.id}>{s.symbol} – {s.company}</option>
          ))}
        </select>
        <input
          className="form-control"
          type="number"
          step="0.01"
          min="0"
          placeholder="Zielkurs ($)"
          value={form.target_price}
          onChange={(e) => setForm({ ...form, target_price: e.target.value })}
        />
        <input
          className="form-control"
          placeholder="Notiz"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
        />
        <button className="btn btn-primary" type="submit">Hinzufügen</button>
      </form>

      <div className="table-responsive">
        <table className="table">
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Unternehmen</th>
              <th className="text-end">Aktuell ($)</th>
              <th className="text-end">Zielkurs ($)</th>
              <th>Notiz</th>
              <th className="text-end">Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {items.map((w) => (
              <tr key={w.stock_id}>
                <td className="fw-bold"><Link to={`/stocks/${w.stock_id}`}>{w.symbol}</Link></td>
                <td>{w.company}</td>
                <td className="text-end">
                  {priceById[w.stock_id] !== undefined ? priceById[w.stock_id].toFixed(2) : "–"}
                </td>
                <td className="text-end">
                  {editId === w.stock_id ? (
                    <input
                      className="form-control"
                      type="number"
                      step="0.01"
                      value={editForm.target_price}
                      onChange={(e) => setEditForm({ ...editForm, target_price: e.target.value })}
                    />
                  ) : (
                    w.target_price !== null ? w.target_price.toFixed(2) : "–"
                  )}
                </td>
                <td>
                  {editId === w.stock_id ? (
                    <input
                      className="form-control"
                      value={editForm.note}
                      onChange={(e) => setEditForm({ ...editForm, note: e.target.value })}
                    />
                  ) : (
                    w.note || <span className="text-muted">–</span>
                  )}
                </td>
                <td className="text-end">
                  <div className="spa-inline">
                    {editId === w.stock_id ? (
                      <>
                        <button className="btn btn-primary" onClick={() => handleSave(w.stock_id)}>Speichern</button>
                        <button className="btn btn-secondary" onClick={() => setEditId(null)}>Abbrechen</button>
                      </>
                    ) : (
                      <button
                        className="btn btn-secondary"
                        onClick={() => {
                          setEditId(w.stock_id);
                          setEditForm({ target_price: w.target_price ?? "", note: w.note || "" });
                        }}
                      >
                        Bearbeiten
                      </button>
                    )}
                    <button className="btn btn-danger" onClick={() => handleRemove(w.stock_id)}>Entfernen</button>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan="6" className="text-muted">Watchlist ist leer.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
