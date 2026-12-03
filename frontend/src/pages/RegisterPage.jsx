import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../api";

/** Registration page sending username, password and confirmation to POST /api/auth/register. */
export default function RegisterPage() {
  const [form, setForm] = useState({ username: "", password: "", confirmation: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirmation) {
      return setError("Passwörter stimmen nicht überein.");
    }
    try {
      await registerUser(form.username.trim(), form.password, form.confirmation);
      navigate("/login");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>Register</h1>
      {error && <div className="alert alert-danger">{error}</div>}

      <form className="spa-form spa-card mt-3" onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label" htmlFor="reg-user">Benutzername</label>
          <input
            id="reg-user"
            className="form-control"
            autoComplete="username"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            required
          />
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="reg-pass">Passwort</label>
          <input
            id="reg-pass"
            className="form-control"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="reg-conf">Passwort bestätigen</label>
          <input
            id="reg-conf"
            className="form-control"
            type="password"
            autoComplete="new-password"
            value={form.confirmation}
            onChange={(e) => setForm({ ...form, confirmation: e.target.value })}
            required
          />
        </div>
        <button className="btn btn-primary" type="submit">Konto erstellen</button>
        <p className="text-muted mt-3 mb-0">
          Bereits registriert? <Link to="/login">Zum Login</Link>
        </p>
      </form>
    </section>
  );
}
