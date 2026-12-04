import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, ErrorBox, Field, Input, Modal, PageHeader, PageLoader, Select } from '../../components/ui';
import { api } from '../../lib/api';
import { fmtDate, money } from '../../lib/format';
import { useAsync, useLoad } from '../../lib/hooks';
import { sectorOf } from '../../lib/sectors';
import { SectorIcon } from '../../components/Icon';

function Trip({ id, onClose, onChanged }) {
  const res = useLoad(() => api.trip(id), [id]);
  const bookings = useLoad(() => api.bookings({ when: 'upcoming' }), []);
  const [pick, setPick] = useState('');
  const { busy, error, run } = useAsync();
  const t = res.data;
  return (
    <Modal open onClose={onClose} title={t?.title ?? 'Trip'} wide>
      {!t ? <PageLoader /> : (
        <div className="space-y-4">
          <ErrorBox message={error || res.error} />
          <p className="text-sm text-ink-500">{t.destination} · {fmtDate(t.start_date)} – {fmtDate(t.end_date)}</p>
          {t.items.length === 0 ? <p className="text-sm text-ink-500">No items yet. Add a booking below, or build a draft with the planner.</p> : (
            <ul className="divide-y divide-sand-100">{t.items.map((it) => { const s = sectorOf(it.kind); return (
              <li key={it.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span><span className="text-clay"><SectorIcon sector={it.kind} /></span> <b>{it.title}</b><span className="block text-xs text-ink-500">{fmtDate(it.day)}{it.booking ? ' · booked' : ''}</span></span>
                <span className="flex items-center gap-2">{it.cost != null && money(it.cost, it.currency)}{it.listing && <Link className="text-clay hover:underline" to={`/listings/${it.listing}`}>View</Link>}</span></li>); })}</ul>
          )}
          {t.totals && <p className="text-right text-sm">Estimated total <b>{money(t.totals.total ?? t.totals.amount ?? 0, t.currency)}</b></p>}
          {bookings.data?.results?.length > 0 && (
            <div className="flex gap-2"><Select value={pick} onChange={(e) => setPick(e.target.value)}><option value="">Add one of your bookings…</option>{bookings.data.results.map((b) => <option key={b.reference} value={b.reference}>{b.title} · {fmtDate(b.start_date)}</option>)}</Select>
              <button className="btn-dark btn-sm" disabled={!pick || busy} onClick={() => run(async () => { await api.addTripBooking(id, pick); setPick(''); res.reload(); onChanged(); })}>Add</button></div>
          )}
          <div className="flex justify-between border-t border-sand-200 pt-3">
            <button className="btn-danger btn-sm" disabled={busy} onClick={() => window.confirm('Delete this trip?') && run(async () => { await api.deleteTrip(id); onChanged(); onClose(); })}>Delete trip</button>
            <button className="btn-ghost btn-sm" disabled={busy} onClick={() => run(async () => { await api.updateTrip(id, { is_public: !t.is_public }); res.reload(); })}>{t.is_public ? 'Stop sharing' : 'Make shareable'}</button>
          </div>
          {t.is_public && <p className="break-all rounded-xl bg-sand-100 p-3 text-xs">{window.location.origin}/trips/shared/{t.share_token}</p>}
        </div>
      )}
    </Modal>
  );
}

export default function Trips() {
  const res = useLoad(() => api.trips(), []);
  const [open, setOpen] = useState(null);
  const [creating, setCreating] = useState(false);
  const [f, setF] = useState({ title: '', destination: '', start_date: '', end_date: '' });
  const { busy, error, run } = useAsync();
  const list = res.data?.results ?? res.data ?? [];
  return (
    <div>
      <PageHeader title="Trips" subtitle="Keep bookings, ideas and plans together." actions={<><Link to="/plan" className="btn-ghost btn-sm">Use the planner</Link><button className="btn-primary btn-sm" onClick={() => setCreating(true)}>New trip</button></>} />
      {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} /> : list.length === 0 ? <Empty title="No trips yet">Create one, or let the planner draft it for you.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((t) => (
          <button key={t.id} onClick={() => setOpen(t.id)} className="card p-5 text-left transition hover:-translate-y-0.5">
            <p className="font-display text-xl font-bold">{t.title}</p><p className="text-sm text-ink-500">{t.destination}</p>
            <p className="mt-3 text-sm">{fmtDate(t.start_date)} – {fmtDate(t.end_date)}</p><p className="text-xs text-ink-500">{t.item_count} item(s)</p></button>))}</div>
      )}
      {open && <Trip id={open} onClose={() => setOpen(null)} onChanged={res.reload} />}
      <Modal open={creating} onClose={() => setCreating(false)} title="New trip">
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.createTrip(f); setCreating(false); setF({ title: '', destination: '', start_date: '', end_date: '' }); res.reload(); }); }}>
          <ErrorBox message={error} />
          <Field label="Name"><Input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label="Destination"><Input value={f.destination} onChange={(e) => setF({ ...f, destination: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-2"><Field label="From"><Input type="date" required value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value })} /></Field><Field label="To"><Input type="date" required min={f.start_date} value={f.end_date} onChange={(e) => setF({ ...f, end_date: e.target.value })} /></Field></div>
          <button className="btn-primary w-full" disabled={busy}>Create</button>
        </form>
      </Modal>
    </div>
  );
}
