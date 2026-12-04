import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorBox, Field, Input, Notice, PageHeader, PageLoader, Select, Tabs, Textarea } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { CURRENCIES } from '../../lib/config';
import { fmtDateTime, money, titleCase } from '../../lib/format';
import { useAsync, useLoad } from '../../lib/hooks';
import { SECTORS } from '../../lib/sectors';
import { useCompany } from './ProviderLayout';

// Must match the server's choices exactly (listings/models.py), otherwise saving fails with a 400.
const TYPES = {
  stay: ['hotel', 'resort', 'apartment', 'guesthouse', 'villa', 'hostel', 'lodge', 'camp', 'bnb'],
  transport: ['economy', 'sedan', 'suv', '4x4', 'van', 'minibus', 'bus', 'luxury', 'motorbike', 'other'],
  activity: ['tour', 'day_trip', 'safari', 'adventure', 'cultural', 'water', 'food_tour', 'wellness', 'workshop', 'other'],
  local: ['restaurant', 'cafe', 'bar', 'guide', 'shop', 'spa', 'photographer', 'driver', 'other'],
};
const DIFFICULTY = ['easy', 'moderate', 'challenging'];
const lines = (v) => (Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x : x.title)).join('\n') : '');
const toList = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);

function Basics({ listing, company, onSaved }) {
  const nav = useNavigate();
  const creating = !listing;
  const sector = listing?.sector ?? company.sector;
  const [f, setF] = useState({
    sector, title: listing?.title ?? '', summary: listing?.summary ?? '', description: listing?.description ?? '', city: listing?.city ?? '', address: listing?.address ?? '',
    country: listing?.country ?? 'KE', currency: listing?.currency ?? 'USD', base_price: listing?.base_price ?? '', cancellation_policy: listing?.cancellation_policy ?? 'moderate',
    payment_policy: listing?.payment_policy ?? 'pay_now', instant_book: listing?.instant_book ?? false, min_guests: listing?.min_guests ?? 1, max_guests: listing?.max_guests ?? 4,
    latitude: listing?.latitude ?? '', longitude: listing?.longitude ?? '',
  });
  const d0 = listing?.details ?? {};
  const [d, setD] = useState({
    type: d0.property_type ?? d0.vehicle_type ?? d0.activity_type ?? d0.service_type ?? TYPES[sector][0],
    star_rating: d0.star_rating ?? '', breakfast_included: !!d0.breakfast_included, pets_allowed: !!d0.pets_allowed,
    seats: d0.seats ?? 4, transmission: d0.transmission ?? 'manual', fuel_type: d0.fuel_type ?? 'petrol', quantity: d0.quantity ?? 1, with_driver: !!d0.with_driver, deposit: d0.deposit ?? 0,
    duration_minutes: d0.duration_minutes ?? 120, difficulty: d0.difficulty ?? 'easy', child_price: d0.child_price ?? '', meeting_point: d0.meeting_point ?? '', max_group_size: d0.max_group_size ?? 12,
    inclusions: lines(d0.inclusions), exclusions: lines(d0.exclusions),
    price_level: d0.price_level ?? 2, capacity_per_slot: d0.capacity_per_slot ?? 20, cuisine: (d0.cuisine ?? []).join(', '),
    hours: d0.opening_hours?.mon ?? '09:00-22:00',
  });
  const { busy, error, run } = useAsync();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const setd = (k) => (e) => setD({ ...d, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const details = () => {
    if (sector === 'stay') return { property_type: d.type, star_rating: d.star_rating ? Number(d.star_rating) : null, breakfast_included: d.breakfast_included, pets_allowed: d.pets_allowed };
    if (sector === 'transport') return { vehicle_type: d.type, seats: Number(d.seats), transmission: d.transmission, fuel_type: d.fuel_type, quantity: Number(d.quantity), with_driver: d.with_driver, deposit: d.deposit || 0 };
    if (sector === 'activity') return { activity_type: d.type, duration_minutes: Number(d.duration_minutes), difficulty: d.difficulty, child_price: d.child_price === '' ? null : d.child_price, meeting_point: d.meeting_point, max_group_size: Number(d.max_group_size), inclusions: toList(d.inclusions), exclusions: toList(d.exclusions) };
    return { service_type: d.type, price_level: Number(d.price_level), capacity_per_slot: Number(d.capacity_per_slot), cuisine: d.cuisine.split(',').map((x) => x.trim()).filter(Boolean),
      opening_hours: Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((k) => [k, d.hours])) };
  };
  const save = (e) => {
    e.preventDefault();
    run(async () => {
      const body = { ...f, base_price: f.base_price === '' ? 0 : f.base_price, min_guests: Number(f.min_guests), max_guests: Number(f.max_guests),
        latitude: f.latitude === '' ? null : f.latitude, longitude: f.longitude === '' ? null : f.longitude, details: details() };
      if (creating) {
        const created = await api.manage.createListing({ ...body, company: company.company });
        nav(`/provider/listings/${created.id}`, { replace: true });
      } else {
        delete body.sector; await api.manage.updateListing(listing.id, body); onSaved();
      }
    });
  };
  const typeOptions = TYPES[sector];
  return (
    <form onSubmit={save} className="space-y-6">
      <ErrorBox message={error} />
      <section className="card space-y-4 p-5"><h2 className="text-lg font-bold">Basics</h2>
        <Field label="Title"><Input required value={f.title} onChange={set('title')} /></Field>
        <Field label="Short summary"><Input maxLength={200} value={f.summary} onChange={set('summary')} /></Field>
        <Field label="Description"><Textarea rows={6} value={f.description} onChange={set('description')} /></Field>
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label="City" className="sm:col-span-2"><Input required value={f.city} onChange={set('city')} /></Field>
          <Field label="Country (2 letters)"><Input maxLength={2} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value.toUpperCase() })} /></Field>
          <Field label="Address"><Input value={f.address} onChange={set('address')} /></Field>
          <Field label="Latitude"><Input type="number" step="any" value={f.latitude} onChange={set('latitude')} /></Field>
          <Field label="Longitude"><Input type="number" step="any" value={f.longitude} onChange={set('longitude')} /></Field>
        </div>
      </section>
      <section className="card space-y-4 p-5"><h2 className="text-lg font-bold">Price & policies</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label="Currency"><Select value={f.currency} onChange={set('currency')}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label={sector === 'stay' ? 'From price (rooms set the real price)' : `Price per ${SECTORS[sector].unit}`} className="sm:col-span-2"><Input type="number" min="0" step="0.01" value={f.base_price} onChange={set('base_price')} /></Field>
          <Field label="Cancellation"><Select value={f.cancellation_policy} onChange={set('cancellation_policy')}>{['flexible', 'moderate', 'strict', 'non_refundable'].map((p) => <option key={p} value={p}>{titleCase(p)}</option>)}</Select></Field>
          <Field label="Payment"><Select value={f.payment_policy} onChange={set('payment_policy')}><option value="pay_now">Pay online to confirm</option><option value="pay_later">Pay later / at venue</option></Select></Field>
          <Field label="Min guests"><Input type="number" min="1" value={f.min_guests} onChange={set('min_guests')} /></Field>
          <Field label="Max guests"><Input type="number" min="1" value={f.max_guests} onChange={set('max_guests')} /></Field>
          <label className="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" checked={f.instant_book} onChange={set('instant_book')} /> Instant book</label>
        </div>
      </section>
      <section className="card space-y-4 p-5"><h2 className="text-lg font-bold">{SECTORS[sector].label} details</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Type"><Select value={d.type} onChange={setd('type')}>{typeOptions.map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}</Select></Field>
          {sector === 'stay' && <><Field label="Stars"><Select value={d.star_rating} onChange={setd('star_rating')}><option value="">None</option>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</Select></Field>
            <div className="space-y-2 pt-6 text-sm"><label className="flex gap-2"><input type="checkbox" checked={d.breakfast_included} onChange={setd('breakfast_included')} /> Breakfast included</label><label className="flex gap-2"><input type="checkbox" checked={d.pets_allowed} onChange={setd('pets_allowed')} /> Pets allowed</label></div></>}
          {sector === 'transport' && <><Field label="Seats"><Input type="number" min="1" value={d.seats} onChange={setd('seats')} /></Field><Field label="Vehicles in fleet"><Input type="number" min="1" value={d.quantity} onChange={setd('quantity')} /></Field>
            <Field label="Transmission"><Select value={d.transmission} onChange={setd('transmission')}><option value="manual">Manual</option><option value="automatic">Automatic</option></Select></Field>
            <Field label="Fuel"><Select value={d.fuel_type} onChange={setd('fuel_type')}>{['petrol', 'diesel', 'hybrid', 'electric'].map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="Deposit"><Input type="number" min="0" value={d.deposit} onChange={setd('deposit')} /></Field>
            <label className="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" checked={d.with_driver} onChange={setd('with_driver')} /> Driver included</label></>}
          {sector === 'activity' && <><Field label="Duration (minutes)"><Input type="number" min="15" value={d.duration_minutes} onChange={setd('duration_minutes')} /></Field>
            <Field label="Difficulty"><Select value={d.difficulty} onChange={setd('difficulty')}>{DIFFICULTY.map((x) => <option key={x} value={x}>{titleCase(x)}</option>)}</Select></Field>
            <Field label="Child price" hint="Blank = adult price"><Input type="number" min="0" value={d.child_price} onChange={setd('child_price')} /></Field>
            <Field label="Max group size"><Input type="number" min="1" value={d.max_group_size} onChange={setd('max_group_size')} /></Field>
            <Field label="Meeting point" className="sm:col-span-2"><Input value={d.meeting_point} onChange={setd('meeting_point')} /></Field>
            <Field label="Included (one per line)" className="sm:col-span-3"><Textarea rows={3} value={d.inclusions} onChange={setd('inclusions')} /></Field>
            <Field label="Not included (one per line)" className="sm:col-span-3"><Textarea rows={3} value={d.exclusions} onChange={setd('exclusions')} /></Field></>}
          {sector === 'local' && <><Field label="Price level"><Select value={d.price_level} onChange={setd('price_level')}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{'$'.repeat(n)}</option>)}</Select></Field>
            <Field label="Guests per time slot"><Input type="number" min="1" value={d.capacity_per_slot} onChange={setd('capacity_per_slot')} /></Field>
            <Field label="Opening hours (every day)" hint="HH:MM-HH:MM, comma-separate split shifts"><Input value={d.hours} onChange={setd('hours')} /></Field>
            <Field label="Cuisine (comma separated)" className="sm:col-span-3"><Input value={d.cuisine} onChange={setd('cuisine')} /></Field></>}
        </div>
      </section>
      <button className="btn-primary" disabled={busy}>{creating ? 'Create listing' : 'Save changes'}</button>
    </form>
  );
}

function Photos({ listing, onChanged }) {
  const res = useLoad(() => api.manage.child(listing.id, 'images'), [listing.id]);
  const [url, setUrl] = useState('');
  const { busy, error, run } = useAsync();
  const imgs = res.data?.results ?? res.data ?? [];
  const upload = (e) => {
    const files = [...e.target.files];
    if (!files.length) return;
    const fd = new FormData();
    files.forEach((f) => fd.append('images', f));
    run(async () => { await api.manage.addChild(listing.id, 'images', fd); e.target.value = ''; res.reload(); onChanged(); });
  };
  return (
    <div className="space-y-4"><ErrorBox message={error} />
      <div className="card space-y-3 p-5"><Field label="Upload photos" hint="JPG/PNG up to 8 MB each"><input type="file" accept="image/*" multiple onChange={upload} disabled={busy} /></Field>
        <div className="flex gap-2"><Input placeholder="…or paste an image URL" value={url} onChange={(e) => setUrl(e.target.value)} /><button className="btn-dark btn-sm" disabled={!url || busy} onClick={() => run(async () => { await api.manage.addChild(listing.id, 'images', { external_url: url }); setUrl(''); res.reload(); onChanged(); })}>Add</button></div></div>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">{imgs.map((im) => (
        <div key={im.id} className="card overflow-hidden"><img src={im.url} alt={im.caption} className="aspect-[4/3] w-full object-cover" />
          <div className="flex items-center justify-between p-2 text-xs">{im.is_cover ? <b className="text-clay">Cover</b> : <button className="font-semibold underline" onClick={() => run(async () => { await api.manage.updateChild(listing.id, 'images', im.id, { is_cover: true }); res.reload(); })}>Make cover</button>}
            <button className="text-red-700" onClick={() => run(async () => { await api.manage.deleteChild(listing.id, 'images', im.id); res.reload(); })}>Remove</button></div></div>))}</div>
    </div>
  );
}

function Rooms({ listing }) {
  const res = useLoad(() => api.manage.child(listing.id, 'rooms'), [listing.id]);
  const [f, setF] = useState({ name: '', capacity: 2, price: '', quantity: 1, beds: '' });
  const { busy, error, run } = useAsync();
  const rooms = res.data?.results ?? res.data ?? [];
  return (
    <div className="space-y-4"><ErrorBox message={error} />
      {rooms.map((r) => <div key={r.id} className="card flex items-center justify-between gap-3 p-4 text-sm"><span><b>{r.name}</b> · sleeps {r.capacity} · {r.quantity} room(s) · {money(r.price, listing.currency)}</span><button className="btn-danger btn-sm" onClick={() => run(async () => { await api.manage.deleteChild(listing.id, 'rooms', r.id); res.reload(); })}>Delete</button></div>)}
      <form className="card grid gap-3 p-5 sm:grid-cols-5" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.manage.addChild(listing.id, 'rooms', f); setF({ name: '', capacity: 2, price: '', quantity: 1, beds: '' }); res.reload(); }); }}>
        <Field label="Room name" className="sm:col-span-2"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Sleeps"><Input type="number" min="1" value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} /></Field>
        <Field label={`Price (${listing.currency})`}><Input required type="number" min="0" step="0.01" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></Field>
        <Field label="How many"><Input type="number" min="1" value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} /></Field>
        <button className="btn-primary btn-sm sm:col-span-5 sm:w-fit" disabled={busy}>Add room type</button></form>
    </div>
  );
}

function Sessions({ listing }) {
  const res = useLoad(() => api.manage.child(listing.id, 'sessions'), [listing.id]);
  const [f, setF] = useState({ starts_at: '', capacity: 10, price_override: '' });
  const { busy, error, run } = useAsync();
  const list = res.data?.results ?? res.data ?? [];
  return (
    <div className="space-y-4"><ErrorBox message={error} />
      {list.map((s) => <div key={s.id} className="card flex items-center justify-between gap-3 p-4 text-sm"><span><b>{fmtDateTime(s.starts_at)}</b> · {s.capacity} spots{s.spots_left != null ? ` (${s.spots_left} left)` : ''}</span><button className="btn-danger btn-sm" onClick={() => run(async () => { await api.manage.deleteChild(listing.id, 'sessions', s.id); res.reload(); })}>Delete</button></div>)}
      <form className="card grid gap-3 p-5 sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.manage.addChild(listing.id, 'sessions', { starts_at: new Date(f.starts_at).toISOString(), capacity: Number(f.capacity), price_override: f.price_override || null }); setF({ starts_at: '', capacity: 10, price_override: '' }); res.reload(); }); }}>
        <Field label="Starts" className="sm:col-span-2"><Input required type="datetime-local" value={f.starts_at} onChange={(e) => setF({ ...f, starts_at: e.target.value })} /></Field>
        <Field label="Capacity"><Input type="number" min="1" value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} /></Field>
        <Field label="Price override"><Input type="number" min="0" value={f.price_override} onChange={(e) => setF({ ...f, price_override: e.target.value })} /></Field>
        <button className="btn-primary btn-sm sm:col-span-4 sm:w-fit" disabled={busy}>Add session</button></form>
    </div>
  );
}

function Pricing({ listing }) {
  const res = useLoad(() => api.manage.child(listing.id, 'price-rules'), [listing.id]);
  const [f, setF] = useState({ name: '', start_date: '', end_date: '', adjustment_type: 'percent', value: '', weekdays: [] });
  const { busy, error, run } = useAsync();
  const list = res.data?.results ?? res.data ?? [];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return (
    <div className="space-y-4"><ErrorBox message={error} /><Notice>Seasonal and weekend pricing. Percent adjusts the base price (+25 = 25% more); fixed replaces it.</Notice>
      {list.map((r) => <div key={r.id} className="card flex items-center justify-between gap-3 p-4 text-sm"><span><b>{r.name}</b> · {r.start_date} → {r.end_date} · {r.adjustment_type === 'percent' ? `${r.value > 0 ? '+' : ''}${r.value}%` : money(r.value, listing.currency)}{r.weekdays?.length ? ` · ${r.weekdays.map((w) => days[w]).join(', ')}` : ''}</span><button className="btn-danger btn-sm" onClick={() => run(async () => { await api.manage.deleteChild(listing.id, 'price-rules', r.id); res.reload(); })}>Delete</button></div>)}
      <form className="card grid gap-3 p-5 sm:grid-cols-5" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.manage.addChild(listing.id, 'price-rules', { ...f, value: f.value }); setF({ ...f, name: '', value: '' }); res.reload(); }); }}>
        <Field label="Name" className="sm:col-span-2"><Input required placeholder="Christmas peak" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="From"><Input required type="date" value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value })} /></Field>
        <Field label="To"><Input required type="date" value={f.end_date} onChange={(e) => setF({ ...f, end_date: e.target.value })} /></Field>
        <Field label="Type"><Select value={f.adjustment_type} onChange={(e) => setF({ ...f, adjustment_type: e.target.value })}><option value="percent">Percent</option><option value="fixed">Fixed price</option></Select></Field>
        <Field label="Value"><Input required type="number" step="0.01" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></Field>
        <div className="flex flex-wrap items-center gap-2 text-xs sm:col-span-4">Only on: {days.map((d, i) => <label key={d} className="flex items-center gap-1"><input type="checkbox" checked={f.weekdays.includes(i)} onChange={() => setF({ ...f, weekdays: f.weekdays.includes(i) ? f.weekdays.filter((x) => x !== i) : [...f.weekdays, i] })} />{d}</label>)}</div>
        <button className="btn-primary btn-sm sm:col-span-5 sm:w-fit" disabled={busy}>Add rule</button></form>
    </div>
  );
}

export default function ListingEdit() {
  const { id } = useParams();
  const company = useCompany();
  const { refreshUser } = useAuth();
  const res = useLoad(() => api.manage.listing(id), [id], { enabled: !!id });
  const [tab, setTab] = useState('basics');
  if (id && res.loading && !res.data) return <PageLoader />;
  if (id && res.error) return <ErrorBox message={res.error} onRetry={res.reload} />;
  const l = res.data;
  const tabs = [{ value: 'basics', label: 'Basics' }, ...(l ? [{ value: 'photos', label: 'Photos' }, ...(l.sector === 'stay' ? [{ value: 'rooms', label: 'Rooms' }] : []), ...(l.sector === 'activity' ? [{ value: 'sessions', label: 'Sessions' }] : []), { value: 'pricing', label: 'Pricing rules' }] : [])];
  return (
    <div className="space-y-4">
      <PageHeader title={l ? l.title : 'New listing'} subtitle={l ? `${SECTORS[l.sector].label} · ${l.status}` : `Creating a ${SECTORS[company.sector]?.label ?? ''} listing for ${company.name}`} actions={<Link to="/provider/listings" className="btn-ghost btn-sm">← Listings</Link>} />
      {!l && <Notice>Save the basics first. Then you can add photos, rooms or sessions and pricing rules.</Notice>}
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'basics' && <Basics key={l?.id ?? 'new'} listing={l} company={company} onSaved={res.reload} />}
      {tab === 'photos' && l && <Photos listing={l} onChanged={() => { res.reload(); refreshUser().catch(() => {}); }} />}
      {tab === 'rooms' && l && <Rooms listing={l} />}
      {tab === 'sessions' && l && <Sessions listing={l} />}
      {tab === 'pricing' && l && <Pricing listing={l} />}
    </div>
  );
}
