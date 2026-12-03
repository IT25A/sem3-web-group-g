const WATCHLIST_KEY = "cashpoor-watchlist";

/** Read all watchlist entries from localStorage. */
export function getWatchlist() {
  try {
    const parsed = JSON.parse(localStorage.getItem(WATCHLIST_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveWatchlist(items) {
  localStorage.setItem(WATCHLIST_KEY, JSON.stringify(items));
  return items;
}

/** Add a stock with optional target price and note to the watchlist. */
export function addWatchlistItem({ stock_id, symbol, company, target_price = "", note = "" }) {
  const items = getWatchlist();
  const id = Number(stock_id);
  if (items.some((item) => item.stock_id === id)) return items;
  return saveWatchlist([
    ...items,
    {
      stock_id: id,
      symbol,
      company,
      target_price: target_price === "" ? null : Number(target_price),
      note: String(note || "").trim(),
    },
  ]);
}

/** Update target price and note of an existing watchlist entry. */
export function updateWatchlistItem(stock_id, { target_price, note }) {
  const id = Number(stock_id);
  return saveWatchlist(
    getWatchlist().map((item) =>
      item.stock_id === id
        ? {
            ...item,
            target_price: target_price === "" || target_price === null ? null : Number(target_price),
            note: String(note || "").trim(),
          }
        : item
    )
  );
}

/** Remove a stock from the watchlist by stock_id. */
export function removeWatchlistItem(stock_id) {
  const id = Number(stock_id);
  return saveWatchlist(getWatchlist().filter((item) => item.stock_id !== id));
}
