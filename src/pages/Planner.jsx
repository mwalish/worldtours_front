import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorBox, Field, Input, Notice, PageHeader, Spinner, cx } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { addDays, fmtDate, money, todayISO } from '../lib/format';
import { useAsync } from '../lib/hooks';
import { SECTORS, sectorOf } from '../lib/sectors';
import { SectorIcon } from '../components/Icon';

const INTERESTS = ['beach', 'wildlife', 'culture', 'food', 'adventure', 'nightlife', 'family', 'relax'];

export default function Planner() {
  const { user, currency } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ city: '', start_date: addDays(todayISO(), 14), end_date: addDays(todayISO(), 18), travelers: 2, budget: '', interests: [], include: ['stay', 'activity', 'local'] });
  const [plan, setPlan] = useState(null);
  const { busy, error, run } = useAsync();
  const toggle = (key, v) => setF((s) => ({ ...s, [key]: s[key].includes(v) ? s[key].filter((x) => x !== v) : [...s[key], v] }));
  const payload = (save) => ({ ...f, travelers: Number(f.travelers), budget: f.budget || undefined, currency, save });

  const generate = (e) => { e.preventDefault(); run(async () => setPlan(await api.suggestTrip(payload(false)))); };
  const save = () => {
    if (!user) return nav('/login', { state: { from: '/plan' } });
    run(async () => { await api.suggestTrip(payload(true)); nav('/account/trips'); });
  };

  const byDay = (plan?.items ?? []).reduce((acc, it) => { const k = it.day ?? 'whole'; (acc[k] ||= []).push(it); return acc; }, {});
  return (
    <div className="container-page max-w-5xl py-10">
      <PageHeader title="Trip planner" subtitle="Tell us where, when and what you like. We'll draft stays, rides, activities and meals you can actually book." />
      <form onSubmit={generate} className="card space-y-4 p-5">
        <ErrorBox message={error} />
        <div className="grid gap-3 md:grid-cols-5">
          <Field label="Destination" className="md:col-span-2"><Input required placeholder="e.g. Diani" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></Field>
          <Field label="From"><Input type="date" min={todayISO()} value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value })} /></Field>
          <Field label="To"><Input type="date" min={addDays(f.start_date, 1)} value={f.end_date} onChange={(e) => setF({ ...f, end_date: e.target.value })} /></Field>
          <Field label="Travelers"><Input type="number" min="1" max="20" value={f.travelers} onChange={(e) => setF({ ...f, travelers: e.target.value })} /></Field>
        </div>
        <div className="grid gap-3 md:grid-cols-[1fr_2fr]">
          <Field label={`Total budget (${currency})`} hint="Optional"><Input type="number" min="0" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} /></Field>
          <fieldset><legend className="label">Include</legend><div className="flex flex-wrap gap-2">{Object.entries(SECTORS).map(([k, v]) => (
            <button type="button" key={k} onClick={() => toggle('include', k)} aria-pressed={f.include.includes(k)} className={cx('chip px-3 py-1.5 text-sm', f.include.includes(k) ? 'bg-clay text-white' : 'bg-white ring-1 ring-sand-300')}><SectorIcon sector={k} /> {v.label}</button>))}</div></fieldset>
        </div>
        <fieldset><legend className="label">Interests</legend><div className="flex flex-wrap gap-2">{INTERESTS.map((i) => (
          <button type="button" key={i} onClick={() => toggle('interests', i)} aria-pressed={f.interests.includes(i)} className={cx('chip px-3 py-1.5 text-sm capitalize', f.interests.includes(i) ? 'bg-clay text-white' : 'bg-white ring-1 ring-sand-300')}>{i}</button>))}</div></fieldset>
        <button className="btn-primary" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : 'Plan my trip'}</button>
      </form>

      {plan && (
        <section className="mt-8 space-y-5" aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-2xl font-bold">{plan.city}, {fmtDate(plan.start_date)} – {fmtDate(plan.end_date)}</h2>
              <p className="text-sm text-ink-500">{plan.nights} nights · {plan.travelers} traveler(s) · est. <b className="text-ink">{money(plan.estimated_total.amount, plan.estimated_total.currency)}</b>{plan.within_budget === false && <span className="text-red-700"> (over budget)</span>}</p></div>
            <button className="btn-dark" onClick={save} disabled={busy || !plan.items.length}>Save to my trips</button>
          </div>
          {plan.items.length === 0 ? <Notice tone="warn">Nothing matched those dates, budget and places yet. Try other dates or a nearby city.</Notice> : Object.entries(byDay).map(([day, items]) => (
            <div key={day}><h3 className="mb-2 text-lg font-bold">{day === 'whole' ? 'Whole trip' : fmtDate(day, { weekday: 'long', day: 'numeric', month: 'short' })}</h3>
              <div className="space-y-2">{items.map((it, i) => { const s = sectorOf(it.sector); return (
                <Link key={i} to={`/listings/${it.listing_id}?start=${plan.start_date}&end=${plan.end_date}&guests=${plan.travelers}`} className="card flex items-center justify-between gap-3 p-4 hover:bg-sand-100">
                  <span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-clay-100 text-lg text-clay"><SectorIcon sector={it.sector} /></span><span><span className="block font-semibold">{it.title}</span><span className="text-xs text-ink-500">{s.label} · {it.city}</span></span></span>
                  <span className="text-sm font-semibold">{money(it.estimated_cost.amount, it.estimated_cost.currency)}</span></Link>); })}</div></div>))}
          <p className="text-xs text-ink-500">{plan.note}</p>
        </section>
      )}
    </div>
  );
}
