import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearAuth,
  createTrade,
  deleteTrade,
  fetchPortfolio,
  fetchStock,
  fetchStocks,
  getToken,
  getUser,
  loginUser,
  registerUser,
  saveAuth,
  updateTradeNote,
} from "./api";

function makeStorage() {
  let store = {};
  return {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
    clear: () => { store = {}; },
  };
}

describe("api client", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", makeStorage());
    vi.stubGlobal("fetch", vi.fn());
  });

  it("saves, reads and clears auth data", () => {
    saveAuth("tok-1", { id: 1, username: "anna" });
    expect(getToken()).toBe("tok-1");
    expect(getUser()).toEqual({ id: 1, username: "anna" });
    clearAuth();
    expect(getToken()).toBeNull();
    expect(getUser()).toBeNull();
  });

  it("attaches Bearer token and builds stock query params", async () => {
    saveAuth("abc", { id: 1, username: "anna" });
    fetch.mockResolvedValue({ ok: true, json: async () => ({ items: [], total: 0 }) });

    await fetchStocks({ sector: "Tech", page: 2, search: "" });
    const [url, opts] = fetch.mock.calls[0];
    expect(url).toBe("/api/stocks?sector=Tech&page=2");
    expect(opts.headers.Authorization).toBe("Bearer abc");
  });

  it("stores token on login and calls all endpoint helpers", async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ token: "t2", user: { id: 2, username: "max" } }),
    });
    await loginUser("max", "pw");
    expect(getToken()).toBe("t2");

    await registerUser("max", "pw", "pw");
    await fetchStock(1);
    await fetchPortfolio();
    await createTrade({ stock_id: 1, side: "BUY", shares: 3, note: "hi" });
    await updateTradeNote(5, "updated");
    await deleteTrade(5);

    expect(fetch).toHaveBeenCalledTimes(7);
  });

  it("throws backend error message on non-OK response", async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: "not enough cash" }),
    });
    await expect(createTrade({ stock_id: 1, side: "BUY", shares: 99, note: "" }))
      .rejects.toThrow("not enough cash");
  });
});
