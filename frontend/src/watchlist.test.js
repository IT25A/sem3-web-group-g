import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addWatchlistItem,
  getWatchlist,
  removeWatchlistItem,
  updateWatchlistItem,
} from "./watchlist";

function makeStorage() {
  let store = {};
  return {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
  };
}

describe("watchlist localStorage CRUD", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", makeStorage());
  });

  it("creates, reads, updates and deletes entries", () => {
    expect(getWatchlist()).toEqual([]);

    addWatchlistItem({ stock_id: 1, symbol: "AAPL", company: "Apple", target_price: "200", note: "buy" });
    addWatchlistItem({ stock_id: 1, symbol: "AAPL", company: "Apple" }); // duplicate ignored
    expect(getWatchlist()).toEqual([
      { stock_id: 1, symbol: "AAPL", company: "Apple", target_price: 200, note: "buy" },
    ]);

    updateWatchlistItem(1, { target_price: "180.5", note: "dip" });
    expect(getWatchlist()[0]).toMatchObject({ target_price: 180.5, note: "dip" });

    removeWatchlistItem(1);
    expect(getWatchlist()).toEqual([]);
  });

  it("recovers safely from invalid JSON in localStorage", () => {
    localStorage.setItem("cashpoor-watchlist", "{broken");
    expect(getWatchlist()).toEqual([]);
  });
});
