import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CardGrid } from '../components/ListingCard';
import SearchBar from '../components/SearchBar';
import { Empty, ErrorBox, Field, Input, PageLoader, Pager, Select, cx } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useLoad } from '../lib/hooks';
import { SECTORS } from '../lib/sectors';
import { SectorIcon } from '../components/Icon';

const SORTS = [['', 'Best match'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'], ['rating', 'Top rated'], ['popular', 'Most popular'], ['newest', 'Newest']];
const AMENITY_HINTS = { stay: ['wifi', 'pool', 'parking', 'breakfast'], transport: ['gps', 'child_seat'], activity: [], local: [] };

export default function Search() {
  const [sp, setSp] = useSearchParams();
  const { currency } = useAuth();
  const [showFilters, setShowFilters] = useState(false);
  const p = Object.fromEntries(sp.entries());
  const page = Number(p.page || 1);
  const sector = p.sector || '';
  const grouped = !sector && !p.page;

  const set = (patch) => {
    const next = new URLSearchParams(sp);
    Object.entries(patch).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)));
    if (!('page' in patch)) next.delete('page');
    setSp(next);
  };

  const params = { q: p.q, sector, city: p.city, min_price: p.min_price, max_price: p.max_price, min_rating: p.min_rating,
    start: p.start, end: p.end, guests: p.guests, sort: p.sort, amenities: p.amenities, page: page > 1 ? page : undefined };
  const key = JSON.stringify(params) + currency;
  const res = useLoad((s) => (grouped ? api.searchGrouped(params, s) : api.search(params, s)), [key]);

  const facets = res.data?.facets;
  return (
    <div className="container-page py-8">
      <SearchBar key={`${p.q}${p.sector}${p.start}${p.end}${p.guests}`} initial={{ q: p.q, sector, start: p.start, end: p.end, guests: p.guests }} compact />
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button onClick={() => set({ sector: '' })} className={cx('chip px-4 py-1.5 text-sm', !sector ? 'bg-ink text-sand' : 'bg-white ring-1 ring-sand-300 hover:bg-sand-100')}>All</button>
        {Object.entries(SECTORS).map(([k, v]) => (
          <button key={k} onClick={() => set({ sector: k })} className={cx('chip gap-1.5 px-4 py-2 text-sm transition-all duration-200', sector === k ? 'bg-clay text-white shadow-card' : 'bg-white ring-1 ring-sand-300 hover:bg-sand-100')}><SectorIcon sector={k} /> {v.label}</button>
        ))}
        {!grouped && <button className="btn-ghost btn-sm ml-auto lg:hidden" onClick={() => setShowFilters((x) => !x)}>Filters</button>}
      </div>

      <div className={cx('mt-6 grid gap-8', !grouped && 'lg:grid-cols-[250px_1fr]')}>
        {!grouped && (
          <aside className={cx('space-y-4 lg:block', showFilters ? 'block' : 'hidden')} aria-label="Filters">
            <div className="card space-y-4 p-4">
              <Field label="Sort by"><Select value={p.sort || ''} onChange={(e) => set({ sort: e.target.value })}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label={`Min ${currency}`}><Input type="number" min="0" defaultValue={p.min_price} onBlur={(e) => set({ min_price: e.target.value })} /></Field>
                <Field label={`Max ${currency}`}><Input type="number" min="0" defaultValue={p.max_price} onBlur={(e) => set({ max_price: e.target.value })} /></Field>
              </div>
              <Field label="Minimum rating"><Select value={p.min_rating || ''} onChange={(e) => set({ min_rating: e.target.value })}><option value="">Any</option><option value="3">3+</option><option value="4">4+</option><option value="4.5">4.5+</option></Select></Field>
              {facets?.cities?.length > 0 && (
                <Field label="City"><Select value={p.city || ''} onChange={(e) => set({ city: e.target.value })}><option value="">Anywhere</option>{facets.cities.map((c) => <option key={c.city} value={c.city}>{c.city} ({c.n})</option>)}</Select></Field>
              )}
              {(AMENITY_HINTS[sector] ?? []).length > 0 && (
                <fieldset><legend className="label">Must have</legend>
                  {AMENITY_HINTS[sector].map((a) => {
                    const on = (p.amenities || '').split(',').includes(a);
                    return (
                      <label key={a} className="flex items-center gap-2 py-1 text-sm capitalize">
                        <input type="checkbox" checked={on} onChange={() => { const cur = (p.amenities || '').split(',').filter(Boolean); set({ amenities: (on ? cur.filter((x) => x !== a) : [...cur, a]).join(',') }); }} />{a.replace('_', ' ')}
                      </label>
                    );
                  })}
                </fieldset>
              )}
              <button className="btn-ghost btn-sm w-full" onClick={() => setSp(sector ? { sector } : {})}>Clear filters</button>
            </div>
          </aside>
        )}

        <section aria-live="polite">
          {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} onRetry={res.reload} /> : grouped ? (
            res.data?.groups?.length ? res.data.groups.map((g) => (
              <div key={g.sector} className="mb-10">
                <div className="mb-4 flex items-end justify-between">
                  <h2 className="text-2xl font-bold" style={{ color: g.accent_color }}>{g.name} <span className="text-base font-normal text-ink-500">· {g.total}</span></h2>
                  {g.total > g.results.length && <button className="text-sm font-semibold text-clay hover:underline" onClick={() => set({ sector: g.sector })}>See all →</button>}
                </div>
                <CardGrid items={g.results} />
              </div>
            )) : <Empty title="Nothing matched">Try a different place or fewer filters.</Empty>
          ) : res.data?.results?.length ? (
            <>
              <p className="mb-4 text-sm text-ink-500">{res.data.count} result{res.data.count === 1 ? '' : 's'}</p>
              <CardGrid items={res.data.results} />
              <Pager data={res.data} page={page} onPage={(n) => set({ page: n })} />
            </>
          ) : <Empty title="Nothing matched">Try a different place, wider dates or fewer filters.</Empty>}
        </section>
      </div>
    </div>
  );
}
