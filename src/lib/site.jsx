import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api';

const DEFAULT = { site_name: 'WorldTours', tagline: 'Stays, rides, experiences and local favourites, with one booking and one payment flow.',
  support_email: '', support_phone: '', announcement: '', allow_partner_applications: true };
const SiteContext = createContext({ site: DEFAULT, refresh: () => {} });
export const useSite = () => useContext(SiteContext);

// Public settings the Super Admin controls (name, tagline, support contact, banner, partner applications).
export function SiteProvider({ children }) {
  const [site, setSite] = useState(DEFAULT);
  const refresh = useCallback(() => api.site().then((s) => { setSite({ ...DEFAULT, ...s }); document.title = s.site_name || DEFAULT.site_name; }).catch(() => {}), []);
  useEffect(() => { refresh(); }, [refresh]);
  return <SiteContext.Provider value={{ site, refresh }}>{children}</SiteContext.Provider>;
}
