import { useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { clearAuth, getUser } from "./api";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import MarketPage from "./pages/MarketPage";
import PortfolioPage from "./pages/PortfolioPage";
import RegisterPage from "./pages/RegisterPage";
import StockDetailPage from "./pages/StockDetailPage";
import TradePage from "./pages/TradePage";
import TransactionsPage from "./pages/TransactionsPage";
import WatchlistPage from "./pages/WatchlistPage";

/** Root SPA component with auth state and all 9 client-side routes. */
export default function App() {
  const [user, setUser] = useState(getUser);

  function handleLogout() {
    clearAuth();
    setUser(null);
  }

  const protect = (page) => (user ? page : <Navigate to="/login" replace />);

  return (
    <>
      <Navbar user={user} onLogout={handleLogout} />
      <main className="container py-5 text-center">
        <Routes>
          <Route path="/" element={<HomePage user={user} />} />
          <Route path="/market" element={<MarketPage />} />
          <Route path="/stocks/:id" element={<StockDetailPage />} />
          <Route path="/portfolio" element={protect(<PortfolioPage />)} />
          <Route path="/trade" element={protect(<TradePage />)} />
          <Route path="/transactions" element={protect(<TransactionsPage />)} />
          <Route path="/watchlist" element={<WatchlistPage />} />
          <Route path="/login" element={<LoginPage onLogin={setUser} />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
