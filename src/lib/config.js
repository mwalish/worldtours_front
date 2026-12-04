export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');
export const ACCESS_KEY = 'wt_access';
export const REFRESH_KEY = 'wt_refresh';
export const USER_KEY = 'wt_user';
export const CURRENCY_KEY = 'wt_currency';
export const COMPANY_KEY = 'wt_company';
export const CURRENCIES = ['USD', 'KES', 'EUR', 'GBP', 'TZS', 'UGX', 'ZAR'];
export const SUPPORT_KEY = 'wt_support_company'; // Super Admin support mode: the company being helped
