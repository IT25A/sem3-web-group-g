import { useEffect, useState } from "react";
import { deleteTrade, fetchPortfolio, updateTradeNote } from "../api";

/** Protected transactions history with inline note editing (PATCH) and reversal (DELETE). */
export default function TransactionsPage() {
  const [trades, setTrades] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [noteText, setNoteText] = useState("");
  const [error, setError] = useState("");

  function load() {
    setError("");
    fetchPortfolio()
      .then((p) => setTrades(p.transactions))
      .catch((err) => setError(err.message));
  }

  useEffect(load, []);

  async function saveNote(id) {
    try {
      await updateTradeNote(id, noteText.trim());
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteTrade(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>Transactions</h1>
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="table-responsive mt-3">
        <table className="table">
          <thead>
            <tr>
              <th>Datum</th>
              <th>Typ</th>
              <th>Symbol</th>
              <th className="text-end">Stück</th>
              <th className="text-end">Kurs ($)</th>
              <th>Notiz</th>
              <th className="text-end">Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {trades.map((t) => (
              <tr key={t.id}>
                <td>{t.created_at}</td>
                <td><span className="spa-badge">{t.side}</span></td>
                <td className="fw-bold">{t.symbol}</td>
                <td className="text-end">{t.shares}</td>
                <td className="text-end">{t.price.toFixed(2)}</td>
                <td>
                  {editingId === t.id ? (
                    <input
                      className="form-control"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                    />
                  ) : (
                    t.note || <span className="text-muted">–</span>
                  )}
                </td>
                <td className="text-end">
                  <div className="spa-inline">
                    {editingId === t.id ? (
                      <>
                        <button className="btn btn-primary" onClick={() => saveNote(t.id)}>Speichern</button>
                        <button className="btn btn-secondary" onClick={() => setEditingId(null)}>Abbrechen</button>
                      </>
                    ) : (
                      <button
                        className="btn btn-secondary"
                        onClick={() => { setEditingId(t.id); setNoteText(t.note || ""); }}
                      >
                        Notiz
                      </button>
                    )}
                    <button className="btn btn-danger" onClick={() => handleDelete(t.id)}>Stornieren</button>
                  </div>
                </td>
              </tr>
            ))}
            {trades.length === 0 && (
              <tr><td colSpan="7" className="text-muted">Noch keine Transaktionen vorhanden.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
