import React, { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import PayPanel from '../components/PayPanel';
import { Badge, ErrorBox, Field, Modal, Notice, PageLoader, RatingInput, Textarea, Input } from '../components/ui';
import { api } from '../lib/api';
import { fmtDate, fmtDateTime, fmtTime, money, titleCase } from '../lib/format';
import { useAsync, useLoad, usePoll } from '../lib/hooks';

const Line = ({ k, v }) => (v ? <div className="flex justify-between gap-4 py-1.5 text-sm"><dt className="text-ink-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div> : null);

function ReviewModal({ booking, open, onClose, onDone }) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const { busy, error, run } = useAsync();
  return (
    <Modal open={open} onClose={onClose} title="How was it?">
      <div className="space-y-3"><ErrorBox message={error} />
        <RatingInput value={rating} onChange={setRating} />
        <Field label="Headline"><Input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Your review"><Textarea value={body} onChange={(e) => setBody(e.target.value)} /></Field>
        <button className="btn-primary w-full" disabled={busy || !body.trim()} onClick={() => run(async () => { await api.createReview({ booking: booking.reference, rating, title, body }); onDone(); })}>Post review</button></div>
    </Modal>
  );
}

export default function Booking() {
  const { reference } = useParams();
  const loc = useLocation();
  const res = useLoad((s) => api.booking(reference, s), [reference]);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');
  const { busy, error, run } = useAsync();
  const b = res.data;

  // While waiting for a payment webhook, keep the page fresh.
  usePoll(async () => { try { res.setData(await api.booking(reference)); } catch { /* ignore */ } return false; }, 8000, b?.status === 'awaiting_payment');

  if (res.loading && !b) return <PageLoader />;
  if (res.error) return <div className="container-page py-12"><ErrorBox message={res.error} onRetry={res.reload} /></div>;

  const lines = b.price_breakdown?.lines ?? [];
  const done = (p) => { setMsg(`Payment received${p?.receipt ? ` · receipt ${p.receipt}` : ''}.`); res.reload(); };
  const cancel = () => run(async () => {
    const d = await api.cancelBooking(b.reference, reason);
    setCancelOpen(false);
    setMsg(d.refund ? `Cancelled. Refund of ${money(d.refund.amount, b.currency)} is ${d.refund.status}.` : 'Cancelled.');
    res.reload();
  });
  const prev = b.cancellation_preview;

  return (
    <div className="container-page max-w-5xl py-8">
      <Link to="/account/bookings" className="text-sm text-ink-500 hover:underline">← My bookings</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-3xl font-bold">{b.title}</h1><p className="text-sm text-ink-500">Reference <span className="font-mono font-semibold text-ink">{b.reference}</span> · {b.company?.name}</p></div>
        <div className="flex gap-2"><Badge status={b.status}>{b.status_label}</Badge><Badge status={b.payment_status} /></div>
      </div>
      <div className="mt-4 space-y-3">
        {loc.state?.justBooked && b.status === 'awaiting_payment' && <Notice tone="warn">Your dates are held{b.expires_at ? ` until ${fmtDateTime(b.expires_at)}` : ''}. Pay to confirm.</Notice>}
        {loc.state?.justBooked && b.status === 'pending' && <Notice tone="ok">Request sent. The host will confirm shortly and you'll get a notification.</Notice>}
        {msg && <Notice tone="ok">{msg}</Notice>}
        <ErrorBox message={error} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="card p-5"><h2 className="mb-2 text-lg font-bold">Trip details</h2><dl>
            <Line k={b.sector === 'transport' ? 'Pick-up' : 'Date'} v={fmtDate(b.start_date)} />
            <Line k={b.sector === 'transport' ? 'Return' : 'Until'} v={b.end_date && b.end_date !== b.start_date ? fmtDate(b.end_date) : ''} />
            <Line k="Time" v={fmtTime(b.start_time)} /><Line k="Option" v={b.unit_name} />
            <Line k="Guests" v={`${b.guests}${b.children ? ` + ${b.children} children` : ''}`} /><Line k="Name" v={b.guest_name} />
            <Line k="Requests" v={b.special_requests} /></dl></section>
          <section className="card p-5"><h2 className="mb-2 text-lg font-bold">Price</h2><dl>
            {lines.map((l, i) => <Line key={i} k={l.label} v={money(l.amount, b.currency)} />)}
            {Number(b.discount_total) > 0 && <Line k={`Promo ${b.promo_code}`} v={`-${money(b.discount_total, b.currency)}`} />}
            <div className="mt-2 flex justify-between border-t border-sand-200 pt-2 font-bold"><dt>Total</dt><dd>{money(b.total, b.currency)}</dd></div>
            <Line k="Paid" v={Number(b.amount_paid) > 0 && money(b.amount_paid, b.currency)} />
            {Number(b.amount_due) > 0 && b.status !== 'cancelled' && <Line k="Due" v={money(b.amount_due, b.currency)} />}</dl></section>
          <section className="card p-5 text-sm"><h2 className="mb-2 text-lg font-bold">Policies</h2><p>Cancellation: <b>{titleCase(b.cancellation_policy)}</b>. {b.payment_policy === 'pay_later' ? 'Pay at the venue / on arrival.' : ''}</p>{b.cancel_reason && <p className="mt-2 text-ink-500">Reason: {b.cancel_reason}</p>}</section>
        </div>

        <aside className="space-y-4">
          {b.can_pay && <section className="card space-y-3 p-5"><h2 className="text-lg font-bold">Pay now</h2><PayPanel booking={b} onPaid={done} /></section>}
          {['confirmed', 'checked_in', 'completed'].includes(b.status) && <Link className="btn-dark w-full" to={`/account/messages`} state={{ booking: b.reference }}>Message host</Link>}
          {b.can_review && <button className="btn-primary w-full" onClick={() => setReviewOpen(true)}>Write a review</button>}
          {b.can_cancel && <button className="btn-danger w-full" onClick={() => setCancelOpen(true)}>Cancel booking</button>}
          <Link className="btn-ghost w-full" to="/support" state={{ booking: b.reference }}>Report a problem</Link>
        </aside>
      </div>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this booking?">
        <div className="space-y-3">
          {prev && <Notice tone={prev.refund_percent ? 'ok' : 'warn'}>Under the {titleCase(prev.policy)} policy you'd get {prev.refund_percent}% of what you paid back ({money(prev.refund_amount, prev.currency)}).</Notice>}
          <Field label="Reason (optional)"><Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => setCancelOpen(false)}>Keep it</button><button className="btn-danger flex-1" disabled={busy} onClick={cancel}>Cancel booking</button></div>
        </div>
      </Modal>
      <ReviewModal booking={b} open={reviewOpen} onClose={() => setReviewOpen(false)} onDone={() => { setReviewOpen(false); setMsg('Thanks for your review!'); res.reload(); }} />
    </div>
  );
}
