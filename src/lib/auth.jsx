import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { ACCESS_KEY, COMPANY_KEY, CURRENCY_KEY, REFRESH_KEY, SUPPORT_KEY, USER_KEY } from './config';
import { store } from './storage';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// Where each kind of person lands after signing in
export const homeFor = (user) => {
  if (user?.role === 'admin') return '/admin';
  if (user?.role === 'support') return '/admin/support';
  if (user?.memberships?.length) return '/provider';
  return '/';
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (store.get(ACCESS_KEY) ? store.getJSON(USER_KEY) : null));
  const [currency, setCurrencyState] = useState(() => store.get(CURRENCY_KEY) || 'USD');
  const [support, setSupportState] = useState(() => store.getJSON(SUPPORT_KEY));  // Super Admin: company being supported

  const persistUser = useCallback((u) => { store.set(USER_KEY, JSON.stringify(u)); setUser(u); }, []);

  const startSession = useCallback((payload) => {
    store.set(ACCESS_KEY, payload.access);
    store.set(REFRESH_KEY, payload.refresh);
    persistUser(payload.user);
    if (payload.user.preferred_currency && !store.get(CURRENCY_KEY)) {
      store.set(CURRENCY_KEY, payload.user.preferred_currency);
      setCurrencyState(payload.user.preferred_currency);
    }
    const first = payload.user.memberships?.[0];
    if (first) store.set(COMPANY_KEY, String(first.company));
  }, [persistUser]);

  const clear = useCallback(() => {
    [ACCESS_KEY, REFRESH_KEY, USER_KEY, COMPANY_KEY, SUPPORT_KEY].forEach(store.remove);
    setUser(null);
    setSupportState(null);
  }, []);

  const logout = useCallback(async () => {
    await api.logout(store.get(REFRESH_KEY));
    clear();
  }, [clear]);

  const refreshUser = useCallback(async () => {
    const u = await api.me();
    persistUser(u);
    return u;
  }, [persistUser]);

  const setCurrency = useCallback((c) => { store.set(CURRENCY_KEY, c); setCurrencyState(c); }, []);

  // Super Admin support mode: act inside any partner's dashboard to help them (every write is audit-logged).
  const enterSupport = useCallback((company) => {
    const c = { company: company.id ?? company.company, name: company.name, sector: company.sector, status: company.status, role: 'owner' };
    store.set(SUPPORT_KEY, JSON.stringify(c));
    store.set(COMPANY_KEY, String(c.company));
    setSupportState(c);
  }, []);
  const exitSupport = useCallback(() => { store.remove(SUPPORT_KEY); store.remove(COMPANY_KEY); setSupportState(null); }, []);

  useEffect(() => {
    window.addEventListener('auth:expired', clear);
    return () => window.removeEventListener('auth:expired', clear);
  }, [clear]);

  // Pick up role / company changes made while the tab was closed.
  useEffect(() => { if (user) refreshUser().catch(() => {}); /* eslint-disable-next-line */ }, []);

  const value = useMemo(() => {
    const isAdmin = user?.role === 'admin';
    const platform = user?.permissions ?? [];
    const memberships = user?.memberships ?? [];
    return {
      user, startSession, logout, refreshUser, currency, setCurrency, enterSupport, exitSupport,
      isAdmin,
      isSupport: user?.role === 'support',
      isStaff: isAdmin || user?.role === 'support',
      // The companies this person may work in. The Super Admin works in the one they are supporting.
      companies: isAdmin ? (support ? [support] : []) : memberships,
      supporting: isAdmin ? support : null,
      isPartner: memberships.length > 0,
      // can('booking.create') or can('company.listings_manage', companyId): the server sends the lists; it enforces them too
      can: (perm, companyId) => {
        if (platform.includes('*') || platform.includes(perm)) return true;
        const m = companyId ? memberships.find((x) => x.company === companyId) : memberships[0];
        return Boolean(m?.permissions?.includes(perm));
      },
    };
  }, [user, support, startSession, logout, refreshUser, currency, setCurrency, enterSupport, exitSupport]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
