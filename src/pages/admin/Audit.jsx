import React, { useState } from 'react';
import { Badge, ErrorBox, PageHeader, PageLoader, Pager, Select, Table } from '../../components/ui';
import { api } from '../../lib/api';
import { fmtDateTime } from '../../lib/format';
import { useLoad } from '../../lib/hooks';

const GROUPS = [['', 'Everything'], ['support.', 'Support work in partner dashboards'], ['user.', 'Accounts and roles'], ['company.', 'Partner businesses'],
  ['settings.', 'System settings'], ['listing.', 'Listings'], ['booking.', 'Bookings'], ['payout', 'Payouts'], ['refund', 'Refunds']];
const short = (m) => { try { const s = Object.entries(m ?? {}).map(([k, v]) => `${k}: ${v}`).join(', '); return s.length > 90 ? `${s.slice(0, 90)}…` : s; } catch { return ''; } };

// Super Admin: who did what (role changes, account actions, listing and booking decisions, settings, support work).
export default function Audit() {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const res = useLoad(() => api.admin.auditLogs({ action, page }), [action, page]);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Super Admin" title="Audit log" subtitle="A record of sensitive actions across the platform, including support work done inside partner dashboards." />
      <Select aria-label="Filter" className="!w-auto" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }}>{GROUPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
      {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} onRetry={res.reload} /> : <>
        <Table rows={res.data.results} empty="Nothing logged yet." columns={[
          { key: 'created_at', label: 'When', render: (r) => fmtDateTime(r.created_at) },
          { key: 'actor_email', label: 'Who', render: (r) => <b>{r.actor_email ?? 'system'}</b> },
          { key: 'action', label: 'Action', render: (r) => <Badge>{r.action}</Badge> },
          { key: 'target', label: 'Target', render: (r) => (r.target_type ? `${r.target_type} #${r.target_id}` : '—') },
          { key: 'metadata', label: 'Detail', className: 'max-w-xs truncate text-ink-500', render: (r) => short(r.metadata) },
          { key: 'ip', label: 'IP', className: 'text-ink-500', render: (r) => r.ip_address ?? '' }]} />
        <Pager data={res.data} page={page} onPage={setPage} /></>}
    </div>
  );
}
