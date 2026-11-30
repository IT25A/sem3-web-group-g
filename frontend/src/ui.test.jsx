import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Navbar from "./components/Navbar";
import TradePage from "./pages/TradePage";
import WatchlistPage from "./pages/WatchlistPage";
import * as api from "./api";

vi.mock("./api", () => ({
  fetchStocks: vi.fn(),
  createTrade: vi.fn(),
}));

const STOCKS = [
  { id: 1, symbol: "AAPL", company: "Apple Inc.", sector: "Tech", price: 189.5 },
  { id: 2, symbol: "MSFT", company: "Microsoft Corp.", sector: "Tech", price: 415.2 },
];

const wrap = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  vi.clearAllMocks();
});

afterEach(cleanup);

describe("Navbar", () => {
  it("shows guest links when logged out", () => {
    wrap(<Navbar user={null} onLogout={vi.fn()} />);
    expect(screen.getByText("Log In")).toBeTruthy();
    expect(screen.getByText("Register")).toBeTruthy();
    expect(screen.queryByText("Portfolio")).toBeNull();
  });

  it("shows user links, toggles theme and logs out", () => {
    const onLogout = vi.fn();
    wrap(<Navbar user={{ id: 1, username: "anna" }} onLogout={onLogout} />);

    expect(screen.getByText("Portfolio")).toBeTruthy();
    const toggle = screen.getByRole("button", { name: /darkmode/i });
    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("cashpoor-theme")).toBe("dark");

    fireEvent.click(screen.getByText("Log Out (anna)"));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});

describe("TradePage", () => {
  it("validates shares and submits a 4-field trade", async () => {
    api.fetchStocks.mockResolvedValue({ items: STOCKS });
    api.createTrade.mockResolvedValue({ id: 10 });

    wrap(<TradePage />);
    await waitFor(() => expect(screen.getByText(/AAPL/)).toBeTruthy());

    fireEvent.change(screen.getByLabelText("Anzahl"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: "Ausführen" }));
    expect(screen.getByText(/ganze Zahl >= 1/)).toBeTruthy();
    expect(api.createTrade).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Aktion"), { target: { value: "BUY" } });
    fireEvent.change(screen.getByLabelText("Anzahl"), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText("Notiz (optional)"), { target: { value: "Langfrist" } });
    fireEvent.click(screen.getByRole("button", { name: "Ausführen" }));

    await waitFor(() => {
      expect(api.createTrade).toHaveBeenCalledWith({
        stock_id: 1,
        side: "BUY",
        shares: 3,
        note: "Langfrist",
      });
    });
    expect(screen.getByText(/Trade erfolgreich/)).toBeTruthy();
  });
});

describe("WatchlistPage", () => {
  it("adds and removes a watchlist entry in localStorage", async () => {
    api.fetchStocks.mockResolvedValue({ items: STOCKS });

    wrap(<WatchlistPage />);
    await waitFor(() => expect(screen.getByText(/AAPL/)).toBeTruthy());
    expect(screen.getByText("Watchlist ist leer.")).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText("Zielkurs ($)"), { target: { value: "175" } });
    fireEvent.change(screen.getByPlaceholderText("Notiz"), { target: { value: "Dip kaufen" } });
    fireEvent.click(screen.getByRole("button", { name: "Hinzufügen" }));

    expect(screen.getByText("Dip kaufen")).toBeTruthy();
    expect(screen.getByText("175.00")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("cashpoor-watchlist"))).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Entfernen" }));
    expect(screen.getByText("Watchlist ist leer.")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("cashpoor-watchlist"))).toEqual([]);
  });
});
