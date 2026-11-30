import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

const THEME_KEY = "cashpoor-theme";

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // localStorage unavailable
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Top navigation bar matching the Cashpoor design, with theme toggle and mobile menu. */
export default function Navbar({ user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(getInitialTheme);
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    const onResize = () => window.innerWidth >= 992 && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore storage errors
    }
    setTheme(next);
  }

  function handleLogout() {
    setMenuOpen(false);
    onLogout();
    navigate("/login");
  }

  const linkClass = ({ isActive }) => `nav-link${isActive ? " is-active" : ""}`;
  const close = () => setMenuOpen(false);

  return (
    <nav className="navbar navbar-expand-md navbar-light bg-light border">
      <div className="container-fluid">
        <NavLink className="navbar-brand" to="/" onClick={close}>
          <img src="/cashpoor_logo.svg" alt="Cashpoor Broker" style={{ height: 50, width: "auto" }} />
        </NavLink>

        <button
          className="cp-navbar-toggler"
          type="button"
          aria-controls="cp-navbar-menu"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Navigation schließen" : "Navigation öffnen"}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span className="cp-hamburger" />
        </button>

        <div className={`cp-navbar-menu${menuOpen ? " is-open" : ""}`} id="cp-navbar-menu">
          <ul className="navbar-nav me-auto mt-2">
            <li className="nav-item"><NavLink className={linkClass} to="/" end onClick={close}>Home</NavLink></li>
            <li className="nav-item"><NavLink className={linkClass} to="/market" onClick={close}>Market</NavLink></li>
            <li className="nav-item"><NavLink className={linkClass} to="/watchlist" onClick={close}>Watchlist</NavLink></li>
            {user && (
              <>
                <li className="nav-item"><NavLink className={linkClass} to="/portfolio" onClick={close}>Portfolio</NavLink></li>
                <li className="nav-item"><NavLink className={linkClass} to="/trade" onClick={close}>Buy / Sell</NavLink></li>
                <li className="nav-item"><NavLink className={linkClass} to="/transactions" onClick={close}>Transactions</NavLink></li>
              </>
            )}
          </ul>

          <div className="navbar-theme">
            <button
              type="button"
              className="theme-toggle"
              data-theme-toggle
              aria-pressed={theme === "dark"}
              aria-label={theme === "dark" ? "Zum Lightmode wechseln" : "Zum Darkmode wechseln"}
              onClick={toggleTheme}
            >
              {theme === "dark" ? "☀ Light Mode" : "☾ Dark Mode"}
            </button>
          </div>

          <ul className="navbar-nav ms-auto mt-2">
            {user ? (
              <li className="nav-item">
                <button type="button" className="nav-link btn btn-link" onClick={handleLogout}>
                  Log Out ({user.username})
                </button>
              </li>
            ) : (
              <>
                <li className="nav-item"><NavLink className={linkClass} to="/register" onClick={close}>Register</NavLink></li>
                <li className="nav-item"><NavLink className={linkClass} to="/login" onClick={close}>Log In</NavLink></li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}
