import React, { useState } from 'react';
import { Badge, ErrorBox, Field, Input, Modal, Notice, PageLoader, Pager, Select, Table, Textarea } from '../../components/ui';
import { api } from '../../lib/api';
import { fmtDate, fmtDateTime, fmtTime, money, titleCase } from '../../lib/format';
import { useAsync, useLoad } from '../../lib/hooks';
import { useCompany } from './ProviderLayout';

const STATUSES = ['', 'pending', 'awaiting_payment', 'confirmed', 'checked_in', 'completed', 'cancelled', 'declined', 'no_show'];

function Detail({ reference, onClose, onChanged, role }) {
  const res = useLoad(() => api.manage.booking(reference), [reference]);
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState('');
  const { busy, error, run } = useAsync();
  const b = res.data;
  const act = (action, body) => run(async () => { await api.manage.bookingAction(reference, action, body); res.reload(); onChanged(); });
  const canManage = role === 'owner' || role === 'manager';
  return (
    <Modal open onClose={onClose} title={`Booking ${reference}`} wide>
      {!b ? <PageLoader /> : (
        <div className="space-y-4 text-sm">
          <ErrorBox message={error || res.error} />
          <div className="flex flex-wrap items-center gap-2"><Badge status={b.status}>{b.status_label}</Badge><Badge status={b.payment_status} /><span className="font-semibold">{b.title}</span></div>
          <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
            <div><dt className="text-ink-500">Guest</dt><dd className="font-medium">{b.guest_name || b.traveler.username}</dd></div>
            <div><dt className="text-ink-500">Contact</dt><dd className="font-medium">{b.guest_phone || b.traveler.phone || '—'} · {b.guest_email || b.traveler.email}</dd></div>
            <div><dt className="text-ink-500">Dates</dt><dd className="font-medium">{fmtDate(b.start_date)}{b.end_date && b.end_date !== b.start_date ? ` → ${fmtDate(b.end_date)}` : ''} {fmtTime(b.start_time)}</dd></div>
            <div><dt className="text-ink-500">Option / guests</dt><dd className="font-medium">{b.unit_name || '—'} · {b.guests}{b.children ? ` + ${b.children}` : ''}</dd></div>
            <div><dt className="text-ink-500">Total / paid</dt><dd className="font-medium">{money(b.total, b.currency)} / {money(b.amount_paid, b.currency)}</dd></div>
            <div><dt className="text-ink-500">Your earnings</dt><dd className="font-medium">{money(b.company_earnings, b.currency)} <span className="text-ink-500">({b.commission_percent}% fee)</span></dd></div>
          </dl>
          {b.special_requests && <Notice>{b.special_requests}</Notice>}
          <div className="flex flex-wrap gap-2 border-t border-sand-200 pt-3">
            {b.status === 'pending' && <><button className="btn-primary btn-sm" disabled={busy} onClick={() => act('confirm')}>Confirm</button><button className="btn-danger btn-sm" disabled={busy} onClick={() => act('decline', { reason })}>Decline</button></>}
            {b.status === 'confirmed' && <><button className="btn-dark btn-sm" disabled={busy} onClick={() => act('check-in')}>Check in</button><button className="btn-ghost btn-sm" disabled={busy} onClick={() => act('complete')}>Complete</button><button className="btn-ghost btn-sm" disabled={busy} onClick={() => act('no-show')}>No-show</button></>}
            {b.status === 'checked_in' && <button className="btn-dark btn-sm" disabled={busy} onClick={() => act('complete')}>Complete</button>}
            {canManage && ['pending', 'awaiting_payment', 'confirmed'].includes(b.status) && <button className="btn-danger btn-sm" disabled={busy} onClick={() => window.confirm('Cancel and refund in full?') && act('cancel', { reason })}>Cancel (full refund)</button>}
          </div>
          {['pending', 'confirmed', 'awaiting_payment'].includes(b.status) && <Field label="Reason (shown to the guest on decline/cancel)"><Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>}
          {Number(b.amount_due) > 0 && ['awaiting_payment', 'confirmed', 'checked_in', 'completed'].includes(b.status) && (
            <div className="flex items-end gap-2 border-t border-sand-200 pt-3"><Field label={`Record cash / bank payment (due ${money(b.amount_due, b.currency)})`} className="flex-1"><Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
              <button className="btn-dark btn-sm" disabled={busy || !amount} onClick={() => run(async () => { await api.manage.recordPayment(reference, { amount, note: 'Recorded by provider' }); setAmount(''); res.reload(); onChanged(); })}>Record</button></div>
          )}
          {b.events?.length > 0 && <details><summary className="cursor-pointer font-semibold">History</summary><ul className="mt-2 space-y-1 text-xs text-ink-500">{b.events.map((e, i) => <li key={i}>{fmtDateTime(e.created_at)} · {titleCase(e.status ?? e.to_status ?? '')} {e.note ? `· ${e.note}` : ''}</li>)}</ul></details>}
        </div>
      )}
    </Modal>
  );
}

export default function ProviderBookings() {
  const company = useCompany();
  const [f, setF] = useState({ status: '', q: '' });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const res = useLoad(() => api.manage.bookings({ ...f, page }), [f.status, f.q, page]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Select aria-label="Status" className="!w-auto" value={f.status} onChange={(e) => { setF({ ...f, status: e.target.value }); setPage(1); }}>{STATUSES.map((s) => <option key={s} value={s}>{s ? titleCase(s) : 'All statuses'}</option>)}</Select>
        <Input aria-label="Search" className="!w-64" placeholder="Search reference or guest" defaultValue={f.q} onKeyDown={(e) => e.key === 'Enter' && (setF({ ...f, q: e.target.value }), setPage(1))} />
      </div>
      {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} onRetry={res.reload} /> : (
        <>
          <Table onRow={(r) => setOpen(r.reference)} empty="No bookings match." rows={res.data.results} columns={[
            { key: 'reference', label: 'Ref', render: (r) => <span className="font-mono text-xs">{r.reference}</span> },
            { key: 'title', label: 'Listing', render: (r) => <><b>{r.title}</b><span className="block text-xs text-ink-500">{r.unit_name}</span></> },
            { key: 'guest', label: 'Guest', render: (r) => r.guest_name || r.traveler?.username },
            { key: 'start_date', label: 'Dates', render: (r) => fmtDate(r.start_date, { day: 'numeric', month: 'short' }) },
            { key: 'status', label: 'Status', render: (r) => <Badge status={r.status}>{r.status_label}</Badge> },
            { key: 'payment_status', label: 'Payment', render: (r) => <Badge status={r.payment_status} /> },
            { key: 'total', label: 'Total', className: 'text-right', render: (r) => money(r.total, r.currency) },
          ]} />
          <Pager data={res.data} page={page} onPage={setPage} />
        </>
      )}
      {open && <Detail reference={open} role={company.role} onClose={() => setOpen(null)} onChanged={res.reload} />}
    </div>
  );
}
