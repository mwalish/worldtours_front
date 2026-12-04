import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { addDays, fmtDateTime, money, nightsBetween, todayISO } from '../lib/format';
import { useAsync, useDebounced } from '../lib/hooks';
import { unitLabel } from '../lib/sectors';
import { ErrorBox, Field, Input, Notice, Select, Spinner, Textarea } from './ui';

const policyText = {
  flexible: 'Free cancellation until 1 day before.', moderate: 'Full refund 5+ days before, 50% 1–4 days before.',
  strict: '50% refund if cancelled 7+ days before.', non_refundable: 'Non-refundable.',
};

export default function BookingWidget({ listing }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [sp] = useState(() => new URLSearchParams(loc.search));
  const sector = listing.sector;
  const rooms = listing.rooms ?? [];
  const sessions = listing.sessions ?? [];

  const [f, setF] = useState({
    room_type: rooms[0]?.id ?? '', session: sessions[0]?.id ?? '',
    start_date: sp.get('start') || addDays(todayISO(), 7),
    end_date: sp.get('end') || addDays(todayISO(), sector === 'transport' ? 10 : 9),
    start_time: '19:00', guests: Number(sp.get('guests')) || (sector === 'activity' ? 2 : 2), children: 0, quantity: 1, promo_code: '', special_requests: '',
  });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'number' ? Number(e.target.value) : e.target.value }));

  const payload = useMemo(() => {
    const base = { listing: listing.id, guests: f.guests, children: f.children, quantity: f.quantity, promo_code: f.promo_code.trim() };
    if (sector === 'stay') return { ...base, room_type: f.room_type, start_date: f.start_date, end_date: f.end_date };
    if (sector === 'transport') return { ...base, start_date: f.start_date, end_date: f.end_date };
    if (sector === 'activity') return { ...base, session: f.session };
    return { ...base, start_date: f.start_date, start_time: f.start_time };
  }, [f, listing.id, sector]);

  const ready = sector === 'stay' ? f.room_type && f.end_date > f.start_date : sector === 'transport' ? f.end_date >= f.start_date : sector === 'activity' ? !!f.session : !!f.start_date;
  const debounced = useDebounced(payload, 400);
  const [quote, setQuote] = useState(null);
  const [problem, setProblem] = useState('');
  const [checking, setChecking] = useState(false);
  const { busy, error, run } = useAsync();

  useEffect(() => {
    if (!ready) { setQuote(null); return undefined; }
    const ctrl = new AbortController();
    setChecking(true); setProblem('');
    const params = { ...debounced }; delete params.listing;
    api.availability(listing.id, params, ctrl.signal)
      .then((d) => { if (d.available) { setQuote(d.quote); } else { setQuote(null); setProblem(d.reason || 'Not available for these choices.'); } })
      .catch((e) => { if (e.name !== 'CanceledError' && e.code !== 'ERR_CANCELED') { setQuote(null); setProblem(e.message); } })
      .finally(() => setChecking(false));
    return () => ctrl.abort();
  }, [debounced, ready, listing.id]);

  const book = () => {
    if (!user) return nav('/login', { state: { from: `/listings/${listing.id}${loc.search}` } });
    run(async () => {
      const b = await api.createBooking({ ...payload, special_requests: f.special_requests });
      nav(`/bookings/${b.reference}`, { state: { justBooked: true } });
    });
  };

  const today = todayISO();
  const cur = quote?.currency ?? listing.currency;
  const selectedRoom = rooms.find((r) => String(r.id) === String(f.room_type));

  return (
    <div className="card space-y-4 p-5 lg:sticky lg:top-24" id="book">
      <p className="text-2xl font-bold">
        {sector === 'stay' && selectedRoom ? money(selectedRoom.price, listing.currency) : money(listing.base_price, listing.currency)}
        <span className="text-sm font-normal text-ink-500"> {unitLabel(listing.price_unit)}</span>
      </p>

      {sector === 'stay' && (
        <>
          <Field label="Room"><Select value={f.room_type} onChange={set('room_type')}>{rooms.map((r) => <option key={r.id} value={r.id}>{r.name} · {money(r.price, listing.currency)} · sleeps {r.capacity}</option>)}</Select></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Check-in"><Input type="date" min={today} value={f.start_date} onChange={set('start_date')} /></Field>
            <Field label="Check-out"><Input type="date" min={addDays(f.start_date, 1)} value={f.end_date} onChange={set('end_date')} /></Field>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Guests"><Input type="number" min="1" max={listing.max_guests || 20} value={f.guests} onChange={set('guests')} /></Field>
            <Field label="Children"><Input type="number" min="0" max="10" value={f.children} onChange={set('children')} /></Field>
            <Field label="Rooms"><Input type="number" min="1" max="10" value={f.quantity} onChange={set('quantity')} /></Field>
          </div>
          {f.end_date > f.start_date && <p className="text-xs text-ink-500">{nightsBetween(f.start_date, f.end_date)} night(s)</p>}
        </>
      )}

      {sector === 'transport' && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Pick-up"><Input type="date" min={today} value={f.start_date} onChange={set('start_date')} /></Field>
            <Field label="Return"><Input type="date" min={f.start_date} value={f.end_date} onChange={set('end_date')} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Passengers"><Input type="number" min="1" max={listing.details?.seats || 20} value={f.guests} onChange={set('guests')} /></Field>
            <Field label="Vehicles"><Input type="number" min="1" max="10" value={f.quantity} onChange={set('quantity')} /></Field>
          </div>
        </>
      )}

      {sector === 'activity' && (
        <>
          <Field label="Date & time">
            {sessions.length ? (
              <Select value={f.session} onChange={set('session')}>
                {sessions.map((s) => <option key={s.id} value={s.id} disabled={s.spots_left === 0}>{fmtDateTime(s.starts_at)} · {s.spots_left === 0 ? 'full' : `${s.spots_left} spots`}</option>)}
              </Select>
            ) : <Notice tone="warn">No upcoming sessions yet. Message the host to ask.</Notice>}
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Adults"><Input type="number" min="1" max="30" value={f.guests} onChange={set('guests')} /></Field>
            <Field label="Children"><Input type="number" min="0" max="30" value={f.children} onChange={set('children')} /></Field>
          </div>
        </>
      )}

      {sector === 'local' && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Date"><Input type="date" min={today} value={f.start_date} onChange={set('start_date')} /></Field>
            <Field label="Time"><Input type="time" value={f.start_time} onChange={set('start_time')} /></Field>
          </div>
          <Field label="Party size"><Input type="number" min="1" max={listing.max_guests || 20} value={f.guests} onChange={set('guests')} /></Field>
        </>
      )}

      <Field label="Promo code"><Input value={f.promo_code} onChange={set('promo_code')} placeholder="Optional" /></Field>
      <Field label="Requests"><Textarea rows={2} maxLength={1000} value={f.special_requests} onChange={set('special_requests')} placeholder="Anything the host should know?" /></Field>

      <div aria-live="polite" className="min-h-6 text-sm">
        {checking && <span className="inline-flex items-center gap-2 text-ink-500"><Spinner className="h-4 w-4" /> Checking availability…</span>}
        {!checking && problem && <p className="rounded-xl bg-red-50 px-3 py-2 text-red-800">{problem}</p>}
      </div>

      {quote && !checking && (
        <div className="space-y-1 rounded-xl bg-sand-100 p-4 text-sm">
          {quote.lines?.map((l, i) => <div key={i} className="flex justify-between gap-3"><span>{l.label}</span><span className="font-medium">{money(l.amount, cur)}</span></div>)}
          {Number(quote.discount) > 0 && <div className="flex justify-between text-emerald-700"><span>Promo {quote.promo_code}</span><span>-{money(quote.discount, cur)}</span></div>}
          <div className="flex justify-between border-t border-sand-300 pt-2 text-base font-bold"><span>Total</span><span>{money(quote.total, cur)}</span></div>
          {quote.meta?.deposit_note && Number(quote.meta.deposit) > 0 && <p className="pt-1 text-xs text-ink-500">Deposit {money(quote.meta.deposit, cur)}. {quote.meta.deposit_note}</p>}
          <p className="pt-1 text-xs text-ink-500">{policyText[quote.cancellation_policy]}</p>
        </div>
      )}

      <ErrorBox message={error} />
      <button className="btn-primary w-full py-3" disabled={!quote || checking || busy} onClick={book}>
        {busy ? <Spinner className="h-4 w-4" /> : quote?.instant_book || quote?.payment_policy === 'pay_now' ? 'Reserve & pay' : 'Request to book'}
      </button>
      <p className="text-center text-xs text-ink-500">{quote?.payment_policy === 'pay_later' ? 'No payment needed now.' : "You won't be charged until you confirm on the next step."}</p>
    </div>
  );
}
