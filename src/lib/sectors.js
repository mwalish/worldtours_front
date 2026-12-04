// Visual identity per sector. Names/taglines come from the API (admins can edit them). Icons are Bootstrap Icons (`bi`);
// the single accent colour is used everywhere, so sectors are told apart by icon and label, not by a rainbow of colours.
export const SECTORS = {
  stay: { label: 'Stays', noun: 'stay', color: '#14654f', tint: '#e5f0eb', unit: 'night', icon: '🛏️', bi: 'building' },
  transport: { label: 'Transport', noun: 'vehicle', color: '#14654f', tint: '#e5f0eb', unit: 'day', icon: '🚙', bi: 'car-front' },
  activity: { label: 'Activities', noun: 'experience', color: '#14654f', tint: '#e5f0eb', unit: 'person', icon: '🧭', bi: 'compass' },
  local: { label: 'Local services', noun: 'place', color: '#14654f', tint: '#e5f0eb', unit: 'booking', icon: '🍽️', bi: 'cup-hot' },
};
export const SECTOR_KEYS = Object.keys(SECTORS);
export const sectorOf = (key) => SECTORS[key] ?? SECTORS.stay;
export const unitLabel = (u) => ({ night: '/ night', day: '/ day', person: '/ person', booking: '/ booking', hour: '/ hour' }[u] ?? '');

export const STATUS_STYLES = {
  awaiting_payment: 'bg-amber-100 text-amber-800',
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-emerald-100 text-emerald-800',
  checked_in: 'bg-sky-100 text-sky-800',
  completed: 'bg-ink/10 text-ink',
  cancelled: 'bg-red-100 text-red-700',
  declined: 'bg-red-100 text-red-700',
  no_show: 'bg-red-100 text-red-700',
  expired: 'bg-sand-200 text-ink-500',
  paid: 'bg-emerald-100 text-emerald-800',
  partial: 'bg-amber-100 text-amber-800',
  unpaid: 'bg-sand-200 text-ink-500',
  refunded: 'bg-sky-100 text-sky-800',
};
