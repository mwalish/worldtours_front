import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import BookingWidget from '../components/BookingWidget';
import { Heart } from '../components/ListingCard';
import { Badge, ErrorBox, Modal, PageLoader, Pager, Stars, Field, Input, Notice, Select, Textarea, Empty } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { fmtDate, fmtTime, money, titleCase } from '../lib/format';
import { useAsync, useLoad } from '../lib/hooks';
import { sectorOf } from '../lib/sectors';

function Gallery({ images, title }) {
  const [i, setI] = useState(0);
  if (!images?.length) return <div className="grid aspect-[16/7] place-items-center rounded-3xl bg-sand-200 text-6xl">🖼️</div>;
  const main = images[Math.min(i, images.length - 1)];
  return (
    <div className="space-y-2">
      <img src={main.url} alt={main.caption || title} className="aspect-[16/8] w-full rounded-3xl object-cover" />
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((im, n) => (
            <button key={im.id} onClick={() => setI(n)} aria-label={`Photo ${n + 1}`} className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl ring-2 ${n === i ? 'ring-clay' : 'ring-transparent'}`}>
              <img src={im.url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const Row = ({ k, v }) => (v === undefined || v === null || v === '' || v === false) ? null : (
  <div className="flex justify-between gap-4 border-b border-sand-100 py-2 text-sm"><dt className="text-ink-500">{k}</dt><dd className="text-right font-medium">{v === true ? 'Yes' : v}</dd></div>
);

function Facts({ l }) {
  const d = l.details ?? {};
  if (l.sector === 'stay') return <dl><Row k="Type" v={titleCase(d.property_type)} /><Row k="Stars" v={d.star_rating && '★'.repeat(d.star_rating)} /><Row k="Check-in" v={fmtTime(d.check_in_time)} /><Row k="Check-out" v={fmtTime(d.check_out_time)} /><Row k="Breakfast included" v={d.breakfast_included} /><Row k="Pets allowed" v={d.pets_allowed} /></dl>;
  if (l.sector === 'transport') return <dl><Row k="Type" v={titleCase(d.vehicle_type)} /><Row k="Vehicle" v={[d.make, d.model, d.year].filter(Boolean).join(' ')} /><Row k="Seats" v={d.seats} /><Row k="Transmission" v={titleCase(d.transmission)} /><Row k="Fuel" v={titleCase(d.fuel_type)} /><Row k="Luggage" v={d.luggage_capacity} /><Row k="Air conditioning" v={d.air_conditioning} /><Row k="Driver included" v={d.with_driver} /><Row k="Mileage" v={d.mileage_limit_km ? `${d.mileage_limit_km} km / day` : 'Unlimited'} /><Row k="Deposit" v={Number(d.deposit) > 0 && money(d.deposit, l.currency)} /></dl>;
  if (l.sector === 'activity') return <dl><Row k="Type" v={titleCase(d.activity_type)} /><Row k="Duration" v={d.duration_minutes && `${Math.floor(d.duration_minutes / 60)}h ${d.duration_minutes % 60 ? (d.duration_minutes % 60) + 'm' : ''}`} /><Row k="Difficulty" v={titleCase(d.difficulty)} /><Row k="Min age" v={d.min_age > 0 && d.min_age} /><Row k="Group size" v={d.max_group_size && `up to ${d.max_group_size}`} /><Row k="Child price" v={d.child_price != null && money(d.child_price, l.currency)} /><Row k="Meeting point" v={d.meeting_point} /></dl>;
  const hours = Object.entries(d.opening_hours ?? {});
  return (
    <div>
      <dl><Row k="Type" v={titleCase(d.service_type)} /><Row k="Cuisine" v={(d.cuisine ?? []).join(', ')} /><Row k="Price level" v={'$'.repeat(d.price_level || 0)} /><Row k="Reservations" v={d.accepts_reservations} /></dl>
      {hours.length > 0 && <div className="mt-3 grid grid-cols-2 gap-x-6 text-sm">{hours.map(([day, h]) => <div key={day} className="flex justify-between py-1"><span className="uppercase text-ink-500">{day}</span><span>{h}</span></div>)}</div>}
    </div>
  );
}

function ListBlock({ title, items }) {
  if (!items?.length) return null;
  return <div><h3 className="mb-2 text-lg font-bold">{title}</h3><ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x, i) => <li key={i}>{typeof x === 'string' ? x : `${x.time ? x.time + ' · ' : ''}${x.title}${x.description ? ' — ' + x.description : ''}`}</li>)}</ul></div>;
}

function Reviews({ listing }) {
  const [page, setPage] = useState(1);
  const [order, setOrder] = useState('newest');
  const res = useLoad((s) => api.listingReviews(listing.id, { page, ordering: order }, s), [listing.id, page, order]);
  const sum = res.data?.summary;
  return (
    <section aria-labelledby="rev" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="rev" className="text-2xl font-bold">Reviews</h2>
        <Select value={order} onChange={(e) => { setOrder(e.target.value); setPage(1); }} className="!w-auto" aria-label="Sort reviews"><option value="newest">Newest</option><option value="highest">Highest</option><option value="lowest">Lowest</option></Select>
      </div>
      {sum && sum.count > 0 && (
        <div className="card grid gap-6 p-5 sm:grid-cols-[auto_1fr]">
          <div><p className="font-display text-5xl font-bold">{Number(sum.average).toFixed(1)}</p><Stars value={sum.average} count={sum.count} /></div>
          <div className="space-y-1">{[5, 4, 3, 2, 1].map((n) => (
            <div key={n} className="flex items-center gap-2 text-xs"><span className="w-3">{n}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand-200"><div className="h-full bg-clay" style={{ width: `${sum.count ? (sum.distribution[n] / sum.count) * 100 : 0}%` }} /></div>
              <span className="w-6 text-right text-ink-500">{sum.distribution[n]}</span></div>))}</div>
        </div>
      )}
      {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} /> : res.data?.results?.length ? (
        <>
          {res.data.results.map((r) => (
            <article key={r.id} className="card p-5">
              <div className="flex items-center justify-between"><p className="font-semibold">{r.author}</p><Stars value={r.rating} /></div>
              <p className="text-xs text-ink-500">Verified booking · {fmtDate(r.created_at)}</p>
              {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
              <p className="mt-1 text-sm">{r.body}</p>
              {r.company_response && <div className="mt-3 rounded-xl bg-sand-100 p-3 text-sm"><p className="text-xs font-semibold uppercase text-ink-500">Response from the host</p>{r.company_response}</div>}
            </article>
          ))}
          <Pager data={res.data} page={page} onPage={setPage} />
        </>
      ) : <Empty title="No reviews yet">Only guests who completed a booking can review.</Empty>}
    </section>
  );
}

function AskHost({ listing, open, onClose }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [message, setMessage] = useState('');
  const { busy, error, run } = useAsync();
  const send = () => run(async () => {
    if (!user) return nav('/login', { state: { from: `/listings/${listing.id}` } });
    const c = await api.startConversation({ listing: listing.id, message });
    nav(`/account/messages/${c.id}`);
  });
  return (
    <Modal open={open} onClose={onClose} title={`Message ${listing.company?.name ?? 'the host'}`}>
      <div className="space-y-3"><ErrorBox message={error} />
        <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ask about availability, pick-up, dietary needs…" />
        <button className="btn-primary w-full" disabled={busy || !message.trim()} onClick={send}>Send message</button></div>
    </Modal>
  );
}

function PriceAlert({ listing }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState('');
  const [done, setDone] = useState(false);
  const { busy, error, run } = useAsync();
  if (!user) return null;
  return (
    <>
      <button className="btn-ghost btn-sm" onClick={() => setOpen(true)}>🔔 Price alert</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Alert me when the price drops">
        {done ? <Notice tone="ok">Done. We'll notify you when it drops to your target.</Notice> : (
          <div className="space-y-3"><ErrorBox message={error} />
            <Field label={`Target price (${listing.currency})`} hint={`Now ${money(listing.base_price, listing.currency)}`}><Input type="number" min="1" value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
            <button className="btn-primary w-full" disabled={busy || !target} onClick={() => run(async () => { await api.createPriceAlert({ listing: listing.id, target_price: target, currency: listing.currency }); setDone(true); })}>Create alert</button></div>
        )}
      </Modal>
    </>
  );
}

export default function ListingDetail() {
  const { id } = useParams();
  const { currency } = useAuth();
  const [ask, setAsk] = useState(false);
  const res = useLoad((s) => api.listing(id, s), [id, currency]);
  if (res.loading) return <PageLoader />;
  if (res.error) return <div className="container-page py-12"><ErrorBox message={res.error} onRetry={res.reload} /><Link to="/search" className="btn-ghost mt-4">Back to search</Link></div>;
  const l = res.data;
  const s = sectorOf(l.sector);
  const co = l.company;
  return (
    <div className="container-page space-y-8 py-8">
      <div className="space-y-2">
        <p className="text-sm"><Link to="/search" className="text-ink-500 hover:underline">Search</Link> / <Link to={`/search?sector=${l.sector}`} className="text-ink-500 hover:underline">{s.label}</Link></p>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">{l.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-ink-500"><Stars value={l.rating_avg} count={l.rating_count} /><span>{[l.address, l.city, l.country].filter(Boolean).join(', ')}</span>{l.subtitle && <span>{l.subtitle}</span>}</p>
          </div>
          <div className="flex items-center gap-2"><PriceAlert listing={l} /><Heart listing={l} className="!bg-white ring-1 ring-sand-300" /></div>
        </div>
      </div>
      <Gallery images={l.images} title={l.title} />
      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-10">
          <section><h2 className="mb-3 text-2xl font-bold">About</h2><p className="whitespace-pre-line text-ink-700">{l.description || l.summary}</p></section>
          <section><h2 className="mb-3 text-2xl font-bold">Details</h2><div className="card p-5"><Facts l={l} /></div></section>
          <ListBlock title="What's included" items={l.details?.inclusions} />
          <ListBlock title="Not included" items={l.details?.exclusions} />
          <ListBlock title="Itinerary" items={l.details?.itinerary} />
          {l.sector === 'stay' && l.rooms?.length > 0 && (
            <section><h2 className="mb-3 text-2xl font-bold">Rooms</h2><div className="grid gap-3">{l.rooms.map((r) => (
              <div key={r.id} className="card flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold">{r.name}</p><p className="text-sm text-ink-500">Sleeps {r.capacity}{r.beds ? ` · ${r.beds}` : ''}{r.size_sqm ? ` · ${r.size_sqm} m²` : ''}</p>{r.description && <p className="mt-1 text-sm">{r.description}</p>}</div><p className="font-bold">{money(r.price, l.currency)}<span className="text-sm font-normal text-ink-500"> / night</span></p></div>))}</div></section>
          )}
          {l.amenities?.length > 0 && <section><h2 className="mb-3 text-2xl font-bold">Amenities</h2><div className="flex flex-wrap gap-2">{l.amenities.map((a) => <span key={a.id} className="chip bg-sand-100 text-ink-700">{a.name}</span>)}</div></section>}
          <section><h2 className="mb-3 text-2xl font-bold">Good to know</h2><div className="card p-5"><dl>
            <Row k="Cancellation" v={titleCase(l.cancellation_policy)} /><Row k="Payment" v={l.payment_policy === 'pay_later' ? 'Pay at the venue / later' : 'Pay online to confirm'} /><Row k="Guests" v={`${l.min_guests}–${l.max_guests}`} /><Row k="Languages" v={(l.languages ?? []).join(', ')} /></dl></div></section>
          {co && (
            <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex items-center gap-3">{co.logo ? <img src={co.logo} alt="" className="h-12 w-12 rounded-full object-cover" /> : <span className="grid h-12 w-12 place-items-center rounded-full bg-sand-200 text-xl">🏢</span>}
                <div><p className="font-semibold">Hosted by {co.name} {co.is_verified && <Badge status="confirmed">Verified</Badge>}</p><p className="text-sm text-ink-500">{co.tagline || `${co.city}, ${co.country}`}</p></div></div>
              <button className="btn-ghost btn-sm" onClick={() => setAsk(true)}>Message host</button>
            </section>
          )}
          <Reviews listing={l} />
        </div>
        <aside><BookingWidget listing={l} /></aside>
      </div>
      <AskHost listing={l} open={ask} onClose={() => setAsk(false)} />
    </div>
  );
}
