import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { createTrade, fetchStocks } from "../api";

/** Protected 4-field trade form (stock_id, side, shares, note) with validation. */
export default function TradePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [stocks, setStocks] = useState([]);
  const [form, setForm] = useState({
    stock_id: params.get("stock_id") || "",
    side: "BUY",
    shares: "1",
    note: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchStocks({ limit: 100 })
      .then((d) => {
        setStocks(d.items);
        if (!form.stock_id && d.items[0]) {
          setForm((f) => ({ ...f, stock_id: String(d.items[0].id) }));
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  const selected = stocks.find((s) => String(s.id) === String(form.stock_id));
  const sharesNum = Number(form.shares);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!form.stock_id) return setError("Bitte eine Aktie wählen.");
    if (!Number.isInteger(sharesNum) || sharesNum < 1) {
      return setError("Anzahl muss eine ganze Zahl >= 1 sein.");
    }
    try {
      await createTrade({
        stock_id: Number(form.stock_id),
        side: form.side,
        shares: sharesNum,
        note: form.note.trim(),
      });
      setSuccess("Trade erfolgreich ausgeführt!");
      setTimeout(() => navigate("/portfolio"), 600);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>Buy / Sell Shares</h1>
      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form className="spa-form spa-card mt-3" onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label className="form-label" htmlFor="trade-stock">Aktie</label>
          <select
            id="trade-stock"
            className="form-select"
            value={form.stock_id}
            onChange={(e) => setForm({ ...form, stock_id: e.target.value })}
            required
          >
            {stocks.map((s) => (
              <option key={s.id} value={s.id}>
                {s.symbol} – {s.company} (${s.price.toFixed(2)})
              </option>
            ))}
          </select>
        </div>

        <div className="mb-3">
          <label className="form-label" htmlFor="trade-side">Aktion</label>
          <select
            id="trade-side"
            className="form-select"
            value={form.side}
            onChange={(e) => setForm({ ...form, side: e.target.value })}
          >
            <option value="BUY">BUY (Kaufen)</option>
            <option value="SELL">SELL (Verkaufen)</option>
          </select>
        </div>

        <div className="mb-3">
          <label className="form-label" htmlFor="trade-shares">Anzahl</label>
          <input
            id="trade-shares"
            className="form-control"
            type="number"
            min="1"
            step="1"
            value={form.shares}
            onChange={(e) => setForm({ ...form, shares: e.target.value })}
            required
          />
        </div>

        <div className="mb-3">
          <label className="form-label" htmlFor="trade-note">Notiz (optional)</label>
          <input
            id="trade-note"
            className="form-control"
            type="text"
            maxLength={120}
            placeholder="z. B. Langfrist-Position"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
        </div>

        {selected && sharesNum > 0 && (
          <p className="text-muted">
            Geschätzter Betrag: <strong>${(selected.price * sharesNum).toFixed(2)}</strong>
          </p>
        )}

        <button className="btn btn-primary" type="submit">Ausführen</button>
      </form>
    </section>
  );
}
