import React, { useState } from 'react';
import { BarChart, ErrorBox, PageLoader, Select, Stat } from '../../components/ui';
import { api } from '../../lib/api';
import { money } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { titleCase } from '../../lib/format';

const sumMoney = (obj) => Object.entries(obj ?? {}).map(([c, v]) => money(v, c)).join(' + ') || '—';

export default function Overview() {
  const [days, setDays] = useState(30);
  const res = useLoad(() => api.manage.overview({ days }), [days]);
  if (res.loading) return <PageLoader />;
  if (res.error) return <ErrorBox message={res.error} onRetry={res.reload} />;
  const d = res.data;
  return (
    <div className="space-y-6">
      <div className="flex justify-end"><Select aria-label="Range" className="!w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))}>{[7, 30, 90].map((n) => <option key={n} value={n}>Last {n} days</option>)}</Select></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Bookings" value={d.bookings} hint={d.conversion_rate != null ? `${d.conversion_rate}% of views` : undefined} />
        <Stat label="Revenue" value={sumMoney(d.revenue)} />
        <Stat label="Your earnings" value={sumMoney(d.your_earnings)} hint="After commission" />
        <Stat label="Rating" value={`${Number(d.rating.average).toFixed(1)} ★`} hint={`${d.rating.count} reviews`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5"><h2 className="mb-3 font-bold">Bookings per day</h2><BarChart series={d.series.map((s) => ({ label: s.date, value: s.bookings }))} /></section>
        <section className="card p-5"><h2 className="mb-3 font-bold">Views per day</h2><BarChart color="#0f766e" series={d.series.map((s) => ({ label: s.date, value: s.views }))} /></section>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5"><h2 className="mb-3 font-bold">Top listings</h2>{d.top_listings.length === 0 ? <p className="text-sm text-ink-500">No bookings in this period.</p> : <ul className="divide-y divide-sand-100 text-sm">{d.top_listings.map((t) => <li key={t.listing} className="flex justify-between py-2"><span>{t.title}</span><span className="text-ink-500">{t.bookings} bookings</span></li>)}</ul>}</section>
        <section className="card p-5"><h2 className="mb-3 font-bold">By status</h2><ul className="divide-y divide-sand-100 text-sm">{Object.entries(d.bookings_by_status).map(([k, v]) => <li key={k} className="flex justify-between py-2"><span>{titleCase(k)}</span><b>{v}</b></li>)}{Object.keys(d.bookings_by_status).length === 0 && <li className="py-2 text-ink-500">Nothing yet.</li>}</ul></section>
      </div>
    </div>
  );
}
