// localStorage can throw (private mode, blocked cookies): never let that crash the app.
export const store = {
  get(key, fallback = null) {
    try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch { return fallback; }
  },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* ignore */ } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* ignore */ } },
  getJSON(key, fallback = null) { try { return JSON.parse(store.get(key)) ?? fallback; } catch { return fallback; } },
};
