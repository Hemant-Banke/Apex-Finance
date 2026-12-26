import { isLive, takesBasis, notePriced } from './pricing';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// ── Response cache: a page revisited soon after renders at once, and parallel asks share one request.
// Any write clears it, so nothing the user changed is ever served stale.
const CACHE_TTL_MS = 60_000;
// Valued responses live as long as the server's price snapshot (PRICE_SNAPSHOT_MS).
const PRICED_TTL_MS = 5 * 60_000;
const UNCACHED = [/^\/auth\//, /^\/import\//];
const baseAdapter = axios.getAdapter(axios.defaults.adapter);
const cache = new Map();   // key → { at, gen, promise, priced, snap }
let gen = 0;
let snapshot = 0;          // newest X-Price-Snapshot seen

// A reply from a newer price snapshot retires valued copies from older ones, so pages never mix them.
function noteSnapshot(entry, res) {
  const at = Number(res?.headers?.['x-price-snapshot']) || 0;
  if (!at) return;
  entry.snap = at;
  if (at <= snapshot) return;
  snapshot = at;
  for (const [k, e] of cache) if (e.priced && e.snap && e.snap < at) cache.delete(k);
}

export function clearResponseCache() { cache.clear(); gen += 1; }

// Each caller gets its own copy, so a page sorting its data in place cannot touch another's.
const hand = (res) => ({ ...res, data: res.data == null ? res.data : structuredClone(res.data) });

api.defaults.adapter = (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (method !== 'get') {
    clearResponseCache();
    return baseAdapter(config).finally(clearResponseCache);
  }
  const url = config.url || '';
  if (UNCACHED.some(re => re.test(url))) return baseAdapter(config);
  // A Refresh asks for fresh data; it also retires the cached copies of that endpoint.
  if (config.params?.fresh) {
    for (const k of cache.keys()) if (k.startsWith(`${url}?`)) cache.delete(k);
    return baseAdapter(config);
  }
  const key = `${url}?${JSON.stringify(config.params || {})}|${config.headers?.Authorization || ''}`;
  const hit = cache.get(key);
  if (hit && hit.gen === gen && Date.now() - hit.at < (hit.priced ? PRICED_TTL_MS : CACHE_TTL_MS)) return hit.promise.then(hand);

  const entry = { at: Date.now(), gen, priced: takesBasis(url), promise: baseAdapter(config) };
  entry.promise.then(res => noteSnapshot(entry, res), () => {});
  cache.set(key, entry);
  entry.promise.catch(() => { if (cache.get(key) === entry) cache.delete(key); });
  return entry.promise.then(hand);
};

// ── Global in-flight request tracking (drives the top progress bar) ──────────
let _inFlight = 0;
const _loadingSubs = new Set();
function _emitLoading() { _loadingSubs.forEach(fn => fn(_inFlight)); }
function _startRequest() { _inFlight += 1; _emitLoading(); }
function _endRequest()   { _inFlight = Math.max(0, _inFlight - 1); _emitLoading(); }

/** Subscribe to in-flight request count. Returns an unsubscribe fn. */
export function subscribeLoading(fn) {
  _loadingSubs.add(fn);
  fn(_inFlight);
  return () => _loadingSubs.delete(fn);
}

// Request interceptor — attach JWT token + track loading
api.interceptors.request.use(
  (config) => {
    _startRequest();
    const token = localStorage.getItem('apex_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Live prices on: every endpoint that values assets is asked for them.
    if (isLive() && takesBasis(config.url)) config.params = { ...config.params, fetchLatestBal: 'true' };
    return config;
  },
  (error) => { _endRequest(); return Promise.reject(error); }
);

// Response interceptor — handle 401
api.interceptors.response.use(
  (response) => {
    _endRequest();
    if (takesBasis(response.config?.url)) notePriced(response.data);
    return response;
  },
  (error) => {
    _endRequest();
    // Don't redirect for login/register — wrong credentials should show an in-page error.
    // All other 401s (including /auth/me on session restore) redirect to login.
    const url = error.config?.url || '';
    const isUnauthenticatedEndpoint = url.includes('/auth/login') || url.includes('/auth/register')
      || url.includes('/auth/google') || url.includes('/auth/apple');
    if (error.response?.status === 401 && !isUnauthenticatedEndpoint) {
      localStorage.removeItem('apex_token');
      localStorage.removeItem('apex_user');
      window.location.href = '/login';
      // Return a never-resolving promise so catch blocks in pages don't fire
      // while the browser is navigating away
      return new Promise(() => {});
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  google: (credential) => api.post('/auth/google', { credential }),
  apple: (payload) => api.post('/auth/apple', payload), // { id_token, user? }
  getMe: () => api.get('/auth/me')
};

// Accounts
export const accountsAPI = {
  getAll: () => api.get('/accounts'),
  getById: (id) => api.get(`/accounts/${id}`),
  getHoldings: (id) => api.get(`/accounts/${id}/holdings`),
  // `growth` swaps the series for a growth-only index (base 100) — see PriceGrapher.
  getDaily: (id, days, growth) => api.get(`/accounts/${id}/daily`, {
    params: { ...(days ? { days } : {}), ...(growth ? { growth: 'true' } : {}) },
  }),
  // Cash/debt account profile: monthly flows, categories, recurring, saving potential.
  getCashflow: (id, months) => api.get(`/accounts/${id}/cashflow`, { params: { months } }),
  create: (data) => api.post('/accounts', data),
  update: (id, data) => api.put(`/accounts/${id}`, data),
  delete: (id) => api.delete(`/accounts/${id}`)
};

// Transactions
export const transactionsAPI = {
  getAll: (params) => api.get('/transactions', { params }),
  // Same filter as getAll: daily in/out, categories, largest outflows, the prior window.
  getInsights: (params) => api.get('/transactions/insights', { params }),
  // What one account held of a symbol on a date: { held, sellable, avgCost, accrued }.
  getPosition: (params) => api.get('/transactions/position', { params }),
  create: (data) => api.post('/transactions', data),
  // Import path. One request, and one store pass server-side — sending rows singly
  // re-prices and re-aggregates every store per row.
  bulkCreate: (transactions) => api.post('/transactions/bulk', { transactions }),
  update: (id, data) => api.put(`/transactions/${id}`, data),
  delete: (id) => api.delete(`/transactions/${id}`),
  // Undo an import: one request, one store pass. Axios puts a DELETE body under
  // `data`, not as the second positional argument.
  bulkDelete: (ids) => api.delete('/transactions/bulk', { data: { ids } })
};

// Dashboard
export const dashboardAPI = {
  getSummary:          ()       => api.get('/dashboard/summary'),
  // The book marked to market — value, unrealised/realised P&L, day change, weight,
  // and allocation by market value. This is what anything about PERFORMANCE reads.
  // `{ account }` scopes it to one account.
  getPortfolio:        (params) => api.get('/dashboard/portfolio', { params }),
  // The raw book at cost, plus fully sold assets (`closed: true`). For callers that need the instrument list.
  getHoldings:         ()       => api.get('/dashboard/holdings'),
  // days omitted / 0 = the whole history
  getCalendar:         () => api.get('/dashboard/calendar'),
  getContribution:     (days, account) => api.get('/dashboard/contribution', { params: { days, ...(account && { account }) } }),
  getIncomeExpense:    (months) => api.get('/dashboard/income-expense',    { params: { months } }),
  // Each month's money: where it came from and where it went, plus the window before.
  getMoneyFlow:        (months) => api.get('/dashboard/money-flow', { params: { months } }),
  // Category totals for one direction — where it goes, and where it comes from.
  getCategoryTotals:   (type, months) => api.get('/dashboard/categories', { params: { type, months } }),
  // Monthly income / spending averages, spending split essential / discretionary / other.
  getSpendingProfile:  (months) => api.get('/dashboard/spending-profile', { params: { months } })
};

// Subscriptions — recurring transactions (SIPs, streaming, rent…). Each due
// occurrence materialises into a real transaction server-side.
export const subscriptionsAPI = {
  getAll: ()            => api.get('/subscriptions'),
  create: (data)        => api.post('/subscriptions', data),
  setActive: (id, active) => api.patch(`/subscriptions/${id}`, { active }),
  delete: (id)          => api.delete(`/subscriptions/${id}`),
};

// Goals — plans, not money; all maths is client-side (lib/goals).
export const goalsAPI = {
  getAll: ()         => api.get('/goals'),
  create: (data)     => api.post('/goals', data),
  update: (id, data) => api.put(`/goals/${id}`, data),
  delete: (id)       => api.delete(`/goals/${id}`),
};

// Market data (search + historical prices via Yahoo Finance proxy)
export const marketAPI = {
  // `indices` — include market indices (Markets can show one; nothing can buy one).
  search: (q, indices)   => api.get('/market/search', { params: indices ? { q, indices: true } : { q } }),
  // assetType/purity are only needed for physical metal, which is priced per gram
  // by type rather than by symbol.
  price:  (symbol, date, opts = {}) => api.get('/market/price', { params: { symbol, date, ...opts } }),
  // `pad` — extra days before the window, at the window's own interval (indicator warm-up).
  ohlc:   (symbol, days, pad) => api.get('/market/ohlc',   { params: days ? { symbol, days, ...(pad ? { pad } : {}) } : { symbol } }),
  // A day-by-day close series for a benchmark index, carried forward across
  // non-trading days — feeds the growth view's comparison overlay.
  indexSeries: (symbol, days) => api.get('/market/index-series', { params: days ? { symbol, days } : { symbol } }),
};

// The Indian market as a whole (the Markets page) — not the user's money.
export const marketsAPI = {
  // `fresh` — the Markets refresh button: bypass the server's caches (it throttles).
  overview: (fresh)              => api.get('/markets/overview', { params: fresh ? { fresh: true } : {} }),
  sectors:  (fresh)              => api.get('/markets/sectors',  { params: fresh ? { fresh: true } : {} }),
  growth:   (symbol, global) => api.get(`/markets/stocks/${encodeURIComponent(symbol)}/growth`, { params: global ? { global: true } : {}, timeout: 90000 }),
  stock:    (symbol, fresh, global) => api.get(`/markets/stocks/${encodeURIComponent(symbol)}`, { params: { ...(fresh ? { fresh: true } : {}), ...(global ? { global: true } : {}) } }),
  asset:    (symbol, fresh)      => api.get(`/markets/assets/${encodeURIComponent(symbol)}`, { params: fresh ? { fresh: true } : {} }),
  flows:    (sessions = 60, fresh) => api.get('/markets/flows',  { params: { sessions, ...(fresh ? { fresh: true } : {}) } }),
};

// India's economy (the Economy page) — served from the server's MacroPoint cache.
export const economyAPI = {
  headline: () => api.get('/economy/headline'),
  external: () => api.get('/economy/external'),
  domestic: () => api.get('/economy/domestic'),
  production: () => api.get('/economy/production'),
  world: () => api.get('/economy/world'),
  country: (iso) => api.get(`/economy/country/${iso}`),
  markets: () => api.get('/economy/markets'),
  story: () => api.get('/economy/story'),
};

// Statement import (parse PDF / HTML / image)
export const importAPI = {
  parse: (formData) => api.post('/import/parse', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
};

// Transaction categories (default + user-defined)
export const categoriesAPI = {
  getAll:  (type) => api.get('/categories', { params: type ? { type } : {} }),
  create:  (data) => api.post('/categories', data),
  // Renames / re-emojis a custom category. The `code` never changes — transactions
  // already filed under it reference it.
  update:  (code, data) => api.patch(`/categories/${encodeURIComponent(code)}`, data),
  delete:  (code) => api.delete(`/categories/${encodeURIComponent(code)}`),
};

// Net Worth store
export const networthAPI = {
  // Today is always appended to the settled series (T cash + T-1 close), so the chart
  // ends where the headline figure does instead of a day short of it.
  // `growth` swaps the series for a growth-only index (base 100) — see PriceGrapher.
  // `basis: 'assets'` charts the invested book alone — no cash, no debt.
  getDaily: (days, growth, basis) => api.get('/networth/daily', {
    params: { ...(days ? { days } : {}), ...(growth ? { growth: 'true' } : {}), ...(basis ? { basis } : {}) },
  }),
  ensure:   ()     => api.post('/networth/ensure'),
  rebuild:  ()     => api.post('/networth/rebuild'),
};

// The assistant — runs on the user's own AI key; the key never comes back from the server.
export const assistantAPI = {
  providers:     ()         => api.get('/assistant/providers'),
  connections:   ()         => api.get('/assistant/connections'),
  // A key check that also lists the models it can use. `connectionId` checks a saved key.
  models:        (data)     => api.post('/assistant/connections/models', data, { timeout: 30000 }),
  connect:       (data)     => api.post('/assistant/connections', data, { timeout: 30000 }),
  updateConnection: (id, d) => api.patch(`/assistant/connections/${id}`, d, { timeout: 30000 }),
  disconnect:    (id)       => api.delete(`/assistant/connections/${id}`),
  conversations: ()         => api.get('/assistant/conversations'),
  conversation:  (id)       => api.get(`/assistant/conversations/${id}`),
  rename:        (id, title) => api.patch(`/assistant/conversations/${id}`, { title }),
  deleteConversation: (id)  => api.delete(`/assistant/conversations/${id}`),

  /**
   * One streamed answer. `onEvent` gets each server event (conversation, text, tool, done, error).
   * fetch, not axios: the browser adapter cannot read a response as it arrives.
   */
  async chat({ conversationId, connectionId, message }, onEvent, signal) {
    const res = await fetch(`${API_BASE_URL}/assistant/chat`, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('apex_token') || ''}` },
      body: JSON.stringify({ conversationId, connectionId, message, live: isLive() }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.message || 'The assistant could not answer right now');
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let cut;
      while ((cut = buf.indexOf('\n\n')) >= 0) {
        const line = buf.slice(0, cut).trim();
        buf = buf.slice(cut + 2);
        if (line.startsWith('data:')) {
          try { onEvent(JSON.parse(line.slice(5))); } catch { /* a malformed event is skipped */ }
        }
      }
    }
  },
};

// The Apex connector (Claude / ChatGPT): its URL, the consent page, and apps with access.
export const mcpAPI = {
  connector: ()               => api.get('/mcp/connector'),
  request:   (id)             => api.get(`/mcp/requests/${encodeURIComponent(id)}`),
  decide:    (id, approve)    => api.post(`/mcp/requests/${encodeURIComponent(id)}`, { approve }),
  grants:    ()               => api.get('/mcp/grants'),
  revoke:    (id)             => api.delete(`/mcp/grants/${id}`),
};

export default api;
