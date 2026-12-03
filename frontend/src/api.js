const API_BASE = "";
const TOKEN_KEY = "cashpoor-token";
const USER_KEY = "cashpoor-user";

/** Read the saved Bearer token from localStorage. */
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

/** Read the saved user object from localStorage, or null if logged out. */
export function getUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}

/** Persist token and user data in localStorage after login. */
export function saveAuth(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

/** Clear token and user data from localStorage on logout. */
export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/** Send a JSON request to the backend, attaching the Bearer token if present. */
export async function apiRequest(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...options.headers };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

/** Register a new account with username, password and confirmation. */
export function registerUser(username, password, confirmation) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ username, password, confirmation }),
  });
}

/** Log in and persist the returned token and user object. */
export async function loginUser(username, password) {
  const data = await apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  saveAuth(data.token, data.user);
  return data;
}

/** Fetch paginated, filtered and sorted stocks. */
export function fetchStocks(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v !== null && v !== undefined) query.set(k, String(v));
  });
  const qs = query.toString();
  return apiRequest(`/api/stocks${qs ? `?${qs}` : ""}`);
}

/** Fetch details for a single stock by ID. */
export function fetchStock(id) {
  return apiRequest(`/api/stocks/${id}`);
}

/** Fetch the logged-in user's portfolio, holdings and transactions. */
export function fetchPortfolio() {
  return apiRequest("/api/portfolio");
}

/** Execute a BUY or SELL trade atomically on the backend. */
export function createTrade({ stock_id, side, shares, note }) {
  return apiRequest("/api/portfolio/trades", {
    method: "POST",
    body: JSON.stringify({ stock_id: Number(stock_id), side, shares: Number(shares), note }),
  });
}

/** Update the note of an existing transaction. */
export function updateTradeNote(id, note) {
  return apiRequest(`/api/portfolio/trades/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ note }),
  });
}

/** Delete and reverse an existing transaction. */
export function deleteTrade(id) {
  return apiRequest(`/api/portfolio/trades/${id}`, { method: "DELETE" });
}
