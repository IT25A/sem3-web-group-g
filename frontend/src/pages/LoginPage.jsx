import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../api";

/** Login page authenticating against POST /api/auth/login. */
export default function LoginPage({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const data = await loginUser(username.trim(), password);
      onLogin(data.user);
      navigate("/portfolio");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>Log In</h1>
      {error && <div className="alert alert-danger">{error}</div>}

      <form className="spa-form spa-card mt-3" onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label" htmlFor="login-user">Benutzername</label>
          <input
            id="login-user"
            className="form-control"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="login-pass">Passwort</label>
          <input
            id="login-pass"
            className="form-control"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button className="btn btn-primary" type="submit">Log In</button>
        <p className="text-muted mt-3 mb-0">
          Noch kein Konto? <Link to="/register">Registrieren</Link>
        </p>
      </form>
    </section>
  );
}
