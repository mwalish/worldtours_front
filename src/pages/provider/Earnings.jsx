import React from 'react';
import { ErrorBox, PageLoader, Stat, Table, Badge } from '../../components/ui';
import { api } from '../../lib/api';
import { fmtDate, money, titleCase } from '../../lib/format';
import { useLoad } from '../../lib/hooks';

export default function Earnings() {
  const res = useLoad(async () => ({ earnings: await api.manage.earnings(), payouts: await api.manage.payouts().catch(() => null) }), []);
  if (res.loading) return <PageLoader />;
  if (res.error) return <ErrorBox message={res.error} onRetry={res.reload} />;
  const { earnings, payouts } = res.data;
  const summary = earnings.summary ?? {};
  const entries = earnings.entries ?? earnings.results ?? [];
  const pay = payouts?.results ?? payouts ?? [];
  return (
    <div className="space-y-8">
      {Object.keys(summary).length === 0 ? <p className="text-sm text-ink-500">No earnings yet. They appear when guests pay.</p> : (
        Object.entries(summary).map(([cur, s]) => (
          <div key={cur} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(s).filter(([, v]) => typeof v !== 'object').map(([k, v]) => <Stat key={k} label={`${titleCase(k)} (${cur})`} value={money(v, cur)} />)}
          </div>
        ))
      )}
      <section><h2 className="mb-3 text-xl font-bold">Ledger</h2>
        <Table empty="No entries yet." rows={entries} columns={[
          { key: 'booking', label: 'Booking', render: (r) => <span className="font-mono text-xs">{r.booking_reference ?? r.booking}</span> },
          { key: 'gross', label: 'Gross', render: (r) => money(r.gross, r.currency) },
          { key: 'commission', label: 'Commission', render: (r) => money(r.commission, r.currency) },
          { key: 'net', label: 'Net', render: (r) => <b>{money(r.net, r.currency)}</b> },
          { key: 'status', label: 'Status', render: (r) => <Badge status={r.status === 'available' ? 'confirmed' : r.status === 'reversed' ? 'cancelled' : 'pending'}>{titleCase(r.status)}</Badge> },
          { key: 'created_at', label: 'Date', render: (r) => fmtDate(r.created_at) },
        ]} />
      </section>
      <section><h2 className="mb-3 text-xl font-bold">Payouts</h2>
        <Table empty="No payouts yet. Available earnings are paid out by the platform." rows={pay} columns={[
          { key: 'created_at', label: 'Date', render: (r) => fmtDate(r.created_at) },
          { key: 'amount', label: 'Amount', render: (r) => <b>{money(r.amount, r.currency)}</b> },
          { key: 'method', label: 'Method' }, { key: 'reference', label: 'Reference' },
        ]} />
      </section>
    </div>
  );
}
