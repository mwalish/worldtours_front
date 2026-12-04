import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, ErrorBox, Notice, PageHeader, PageLoader, Select, Stat } from '../../components/ui';
import { api } from '../../lib/api';
import { money, titleCase } from '../../lib/format';
import { useLoad } from '../../lib/hooks';

export default function Overview() {
  const [days, setDays] = useState(30);
  const res = useLoad(() => api.admin.overview({ days }), [days]);
  if (res.loading) return <PageLoader />;
  if (res.error) return <ErrorBox message={res.error} onRetry={res.reload} />;
  const d = res.data;
  const todo = [[d.pending_company_approvals, 'company applications to review', '/admin/companies'], [d.open_tickets, 'open support tickets', '/admin/support'], [d.pending_refunds, 'refunds to process', '/admin/money']].filter(([n]) => n > 0);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Super Admin" title="Network overview" subtitle="How the whole platform is doing." />
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap gap-2">{todo.map(([n, l, to]) => <Link key={l} to={to}><Notice tone="warn"><b>{n}</b> {l} →</Notice></Link>)}</div>
        <Select aria-label="Range" className="!w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))}>{[7, 30, 90].map((n) => <option key={n} value={n}>Last {n} days</option>)}</Select></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="GMV" value={money(d.gmv_usd, 'USD')} /><Stat label="Platform commission" value={money(d.platform_commission_usd, 'USD')} />
        <Stat label="Bookings" value={d.bookings.total} /><Stat label="Users" value={d.users.total} hint={`+${d.users.new} new`} />
        <Stat label="Payment failures" value={`${d.payments.failure_rate}%`} hint={`${d.payments.failed} of ${d.payments.settled}`} /><Stat label="Payouts available" value={money(d.payouts_available_usd, 'USD')} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5"><h2 className="mb-3 font-bold">GMV per day (USD)</h2><BarChart series={d.series.map((s) => ({ label: s.date, value: s.gmv_usd }))} /></section>
        <section className="card p-5"><h2 className="mb-3 font-bold">Bookings per day</h2><BarChart series={d.series.map((s) => ({ label: s.date, value: s.bookings }))} /></section>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {[['Bookings by sector', d.bookings.by_sector], ['Live listings by sector', d.listings_by_sector], ['Companies by status', d.companies]].map(([t, obj]) => (
          <section key={t} className="card p-5"><h2 className="mb-2 font-bold">{t}</h2><ul className="divide-y divide-sand-100 text-sm">{Object.entries(obj).map(([k, v]) => <li key={k} className="flex justify-between py-2"><span>{titleCase(k)}</span><b>{v}</b></li>)}{!Object.keys(obj).length && <li className="py-2 text-ink-500">None yet.</li>}</ul></section>))}
      </div>
      <section className="card p-5"><h2 className="mb-2 font-bold">Top companies</h2><ul className="divide-y divide-sand-100 text-sm">{d.top_companies.map((c) => <li key={c.company} className="flex justify-between py-2"><span>{c.name}</span><span className="text-ink-500">{c.bookings} bookings</span></li>)}{!d.top_companies.length && <li className="py-2 text-ink-500">No paid bookings yet.</li>}</ul></section>
    </div>
  );
}
