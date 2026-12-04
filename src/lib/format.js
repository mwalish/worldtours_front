export const SYMBOLS = { USD: '$', EUR: '€', GBP: '£', KES: 'KSh ', TZS: 'TSh ', UGX: 'USh ', ZAR: 'R ' };

export function money(amount, currency = 'USD') {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '—';
  const hasCents = Math.abs(n % 1) > 0.004;
  const text = n.toLocaleString('en-US', { minimumFractionDigits: hasCents ? 2 : 0, maximumFractionDigits: 2 });
  return `${SYMBOLS[currency] ?? currency + ' '}${text}`;
}

// Listing cards carry display_price = {amount, currency}; fall back to the base price.
export const priceOf = (l) => money(l.display_price?.amount ?? l.base_price, l.display_price?.currency ?? l.currency);

export function fmtDate(value, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '';
  const d = typeof value === 'string' && value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', opts);
}
export const fmtDateTime = (v) => (v ? new Date(v).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '');
export const fmtTime = (v) => (v ? String(v).slice(0, 5) : '');

export const isoDate = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const todayISO = () => isoDate(new Date());
export const addDays = (iso, n) => { const d = new Date(`${iso}T00:00:00`); d.setDate(d.getDate() + n); return isoDate(d); };
export const nightsBetween = (a, b) => (a && b ? Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / 864e5) : 0);

export const titleCase = (s = '') => s.replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
export const list = (data) => (Array.isArray(data) ? data : data?.results ?? []);
export const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== '' && v != null && v !== false));
