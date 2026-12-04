// The only file that talks to the WorldTours API (/api/v1). Pages call `api.*`.
// Access token (15 min) is refreshed transparently with the rotating refresh token.
import axios from 'axios';
import { ACCESS_KEY, API_BASE, COMPANY_KEY, CURRENCY_KEY, REFRESH_KEY } from './config';
import { store } from './storage';

const http = axios.create({ baseURL: `${API_BASE}/api/v1`, timeout: 25000 });

export class ApiError extends Error {
  constructor(message, status = 0, data = null) { super(message); this.status = status; this.data = data; }
}
export const isCancel = (e) => axios.isCancel(e) || e?.code === 'ERR_CANCELED';

http.interceptors.request.use((config) => {
  const token = store.get(ACCESS_KEY);
  if (token && !config.skipAuth) config.headers.Authorization = `Bearer ${token}`;
  const company = store.get(COMPANY_KEY);
  if (company && config.url?.startsWith('manage/')) config.headers['X-Company-Id'] = company;
  return config;
});

let refreshing = null;
function refreshTokens() {
  const refresh = store.get(REFRESH_KEY);
  if (!refresh) return Promise.reject(new Error('no refresh token'));
  refreshing ||= axios
    .post(`${API_BASE}/api/v1/auth/refresh/`, { refresh })
    .then(({ data }) => {
      store.set(ACCESS_KEY, data.access);
      store.set(REFRESH_KEY, data.refresh);
      return data.access;
    })
    .finally(() => { refreshing = null; });
  return refreshing;
}

http.interceptors.response.use(
  (r) => r,
  async (error) => {
    const { response, config } = error;
    if (response?.status === 401 && config && !config._retried && !config.skipAuth && store.get(REFRESH_KEY)) {
      config._retried = true;
      try {
        const access = await refreshTokens();
        config.headers.Authorization = `Bearer ${access}`;
        return http.request(config);
      } catch {
        window.dispatchEvent(new Event('auth:expired'));
      }
    } else if (response?.status === 401 && store.get(ACCESS_KEY) && !config?.skipAuth) {
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  },
);

const toError = (e) => {
  if (isCancel(e)) return e;
  if (e.response) {
    const d = e.response.data;
    const msg = d?.message || d?.detail || (e.response.status >= 500 ? 'Something went wrong on our side. Try again.' : `Request failed (${e.response.status})`);
    return new ApiError(msg, e.response.status, d);
  }
  return new ApiError('Cannot reach the server. Check your connection and try again.');
};

const currencyParam = () => store.get(CURRENCY_KEY) || undefined;
async function call(method, url, { params, data, signal, skipAuth, currency } = {}) {
  try {
    const p = { ...(params || {}) };
    if (currency) p.currency = currencyParam();
    Object.keys(p).forEach((k) => (p[k] === '' || p[k] == null || p[k] === undefined) && delete p[k]);
    const res = await http.request({ method, url, params: p, data, signal, skipAuth });
    return res.data;
  } catch (e) { throw toError(e); }
}
const get = (url, params, signal, currency = false) => call('get', url, { params, signal, currency });
const post = (url, data, opts) => call('post', url, { data, ...opts });
const patch = (url, data) => call('patch', url, { data });
const del = (url) => call('delete', url);

export const api = {
  // --- auth ---
  register: (b) => post('auth/register/', b, { skipAuth: true }),
  login: (b) => post('auth/login/', b, { skipAuth: true }),
  logout: (refresh) => post('auth/logout/', { refresh }).catch(() => null),
  me: () => get('auth/me/'),
  updateMe: (b) => patch('auth/me/', b),
  changePassword: (b) => post('auth/change-password/', b),
  forgotPassword: (email) => post('auth/password-reset/', { email }, { skipAuth: true }),
  resetPassword: (b) => post('auth/password-reset/confirm/', b, { skipAuth: true }),
  verifyEmail: (b) => post('auth/verify-email/confirm/', b, { skipAuth: true }),
  resendVerification: () => post('auth/verify-email/request/'),

  // --- discovery ---
  sectors: (s) => get('sectors/', {}, s, false),
  site: () => get('site/'),
  search: (params, s) => get('search/', params, s, true),
  searchGrouped: (params, s) => get('search/', { ...params, group: 1 }, s, true),
  autocomplete: (q, s) => get('search/autocomplete/', { q }, s),
  destinations: (s) => get('destinations/', { limit: 8 }, s),
  trending: (params, s) => get('trending/', params, s, true),
  recommendations: (s) => get('recommendations/', {}, s, true),
  amenities: () => get('amenities/'),

  // --- listings ---
  listing: (id, s) => get(`listings/${id}/`, {}, s, true),
  availability: (id, params, s) => get(`listings/${id}/availability/`, params, s),
  calendar: (id, month, s) => get(`listings/${id}/calendar/`, { month }, s),
  listingReviews: (id, params, s) => get(`listings/${id}/reviews/`, params, s),
  company: (id) => get(`companies/${id}/`),

  // --- bookings ---
  quote: (b) => post('bookings/quote/', b),
  createBooking: (b) => post('bookings/', b),
  bookings: (params, s) => get('bookings/', params, s),
  booking: (ref, s) => get(`bookings/${ref}/`, {}, s),
  cancelBooking: (ref, reason) => post(`bookings/${ref}/cancel/`, { reason }),
  voucher: (ref) => get(`bookings/${ref}/voucher/`),

  // --- payments ---
  paymentConfig: () => get('payments/config/'),
  pay: (b) => post('payments/initiate/', b),
  payment: (id, s) => get(`payments/${id}/`, {}, s),

  // --- reviews / favourites / alerts / notifications ---
  createReview: (b) => post('reviews/', b),
  myReviews: () => get('reviews/'),
  favorites: () => get('favorites/', {}, undefined, true),
  addFavorite: (listing) => post('favorites/', { listing }),
  removeFavorite: (id) => del(`favorites/${id}/`),
  priceAlerts: () => get('price-alerts/'),
  createPriceAlert: (b) => post('price-alerts/', b),
  deletePriceAlert: (id) => del(`price-alerts/${id}/`),
  notifications: (params) => get('notifications/', params),
  markAllNotifications: () => post('notifications/mark-read/', { all: true }),
  markNotifications: (ids) => post('notifications/mark-read/', { ids }),
  notificationCount: () => get('notifications/unread-count/'),

  // --- messaging ---
  conversations: () => get('conversations/'),
  startConversation: (b) => post('conversations/', b),
  messages: (id, after) => get(`conversations/${id}/messages/`, { after }),
  sendMessage: (id, body) => post(`conversations/${id}/messages/`, { body }),
  unreadCount: () => get('conversations/unread-count/'),

  // --- trips / support ---
  trips: () => get('trips/'),
  trip: (id) => get(`trips/${id}/`),
  createTrip: (b) => post('trips/', b),
  updateTrip: (id, b) => patch(`trips/${id}/`, b),
  deleteTrip: (id) => del(`trips/${id}/`),
  sharedTrip: (token) => call('get', `trips/shared/${token}/`, { skipAuth: true }),
  suggestTrip: (b) => post('trips/suggest/', b),
  addTripBooking: (id, booking) => post(`trips/${id}/add-booking/`, { booking }),
  faqs: () => get('faqs/'),
  tickets: () => get('support/tickets/'),
  ticket: (id) => get(`support/tickets/${id}/`),
  createTicket: (b) => post('support/tickets/', b),
  ticketReply: (id, body) => post(`support/tickets/${id}/messages/`, { body }),

  // --- provider (manage/) ---
  registerCompany: (b) => post('companies/register/', b),
  manage: {
    companies: () => get('manage/companies/'),
    overview: (params) => get('manage/analytics/overview/', params),
    listings: (params) => get('manage/listings/', params),
    listing: (id) => get(`manage/listings/${id}/`),
    createListing: (b) => post('manage/listings/', b),
    updateListing: (id, b) => patch(`manage/listings/${id}/`, b),
    deleteListing: (id) => del(`manage/listings/${id}/`),
    child: (id, kind) => get(`manage/listings/${id}/${kind}/`),
    addChild: (id, kind, b) => post(`manage/listings/${id}/${kind}/`, b),
    updateChild: (id, kind, cid, b) => patch(`manage/listings/${id}/${kind}/${cid}/`, b),
    deleteChild: (id, kind, cid) => del(`manage/listings/${id}/${kind}/${cid}/`),
    bookings: (params) => get('manage/bookings/', params),
    booking: (ref) => get(`manage/bookings/${ref}/`),
    bookingAction: (ref, action, body) => post(`manage/bookings/${ref}/${action}/`, body || {}),
    recordPayment: (ref, b) => post(`manage/bookings/${ref}/record-payment/`, b),
    earnings: (params) => get('manage/earnings/', params),
    payouts: () => get('manage/payouts/'),
    reviews: (params) => get('manage/reviews/', params),
    respond: (id, response) => post(`manage/reviews/${id}/respond/`, { response }),
    conversations: () => get('manage/conversations/'),
    messages: (id, after) => get(`manage/conversations/${id}/messages/`, { after }),
    sendMessage: (id, body) => post(`manage/conversations/${id}/messages/`, { body }),
    promos: () => get('manage/promos/'),
    createPromo: (b) => post('manage/promos/', b),
    updatePromo: (id, b) => patch(`manage/promos/${id}/`, b),
    deletePromo: (id) => del(`manage/promos/${id}/`),
    members: (cid) => get(`manage/companies/${cid}/members/`),
    addMember: (cid, b) => post(`manage/companies/${cid}/members/`, b),
    removeMember: (cid, id) => del(`manage/companies/${cid}/members/${id}/`),
    updateCompany: (id, b) => patch(`manage/companies/${id}/`, b),
    calendarLink: () => get('manage/calendar-link/'),
  },

  // --- admin ---
  admin: {
    overview: (params) => get('admin/analytics/overview/', params),
    companies: (params) => get('admin/companies/', params),
    companyAction: (id, action, body) => post(`admin/companies/${id}/${action}/`, body || {}),
    updateCompany: (id, b) => patch(`admin/companies/${id}/`, b),
    users: (params) => get('admin/users/', params),
    createUser: (b) => post('admin/users/', b),
    updateUser: (id, b) => patch(`admin/users/${id}/`, b),
    createCompany: (b) => post('admin/companies/', b),
    settings: () => get('admin/settings/'),
    updateSettings: (b) => patch('admin/settings/', b),
    sectors: () => get('admin/sectors/'),
    updateSector: (id, b) => patch(`admin/sectors/${id}/`, b),
    refunds: (params) => get('admin/refunds/', params),
    processRefund: (id, b) => post(`admin/refunds/${id}/process/`, b || {}),
    payments: (params) => get('admin/payments/', params),
    payouts: () => get('admin/payouts/'),
    createPayout: (b) => post('admin/payouts/', b),
    tickets: (params) => get('admin/support/tickets/', params),
    ticket: (id) => get(`admin/support/tickets/${id}/`),
    ticketReply: (id, body) => post(`admin/support/tickets/${id}/messages/`, { body }),
    auditLogs: (params) => get('admin/audit-logs/', params),
    reviews: (params) => get('admin/reviews/', params),
  },
};
