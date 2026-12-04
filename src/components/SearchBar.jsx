import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useDebounced } from '../lib/hooks';
import { SECTORS } from '../lib/sectors';

export default function SearchBar({ initial = {}, compact }) {
  const nav = useNavigate();
  const [q, setQ] = useState(initial.q ?? '');
  const [sector, setSector] = useState(initial.sector ?? '');
  const [start, setStart] = useState(initial.start ?? '');
  const [end, setEnd] = useState(initial.end ?? '');
  const [guests, setGuests] = useState(initial.guests ?? '');
  const [sugg, setSugg] = useState([]);
  const [open, setOpen] = useState(false);
  const debounced = useDebounced(q, 250);
  const box = useRef(null);

  useEffect(() => {
    if (debounced.trim().length < 2) { setSugg([]); return undefined; }
    const ctrl = new AbortController();
    api.autocomplete(debounced, ctrl.signal).then((d) => setSugg([
      ...(d.destinations ?? []).map((x) => ({ label: x.city, hint: `${x.listing_count} places` })),
      ...(d.listings ?? []).map((x) => ({ label: x.title, hint: x.city })),
      ...(d.companies ?? []).map((x) => ({ label: x.name, hint: 'Business' })),
    ])).catch(() => {});
    return () => ctrl.abort();
  }, [debounced]);
  useEffect(() => {
    const off = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, []);

  const submit = (e, override) => {
    e?.preventDefault();
    const p = new URLSearchParams();
    const text = override ?? q;
    if (text.trim()) p.set('q', text.trim());
    if (sector) p.set('sector', sector);
    if (start) p.set('start', start);
    if (end) p.set('end', end);
    if (guests) p.set('guests', guests);
    setOpen(false);
    nav(`/search?${p}`);
  };
  
  return (
    <form onSubmit={submit} className={`card grid gap-2 p-2 ${compact ? 'lg:grid-cols-[2fr_1fr_1fr_1fr_.7fr_auto]' : 'md:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_.7fr_auto]'}`}>
      <div ref={box} className="relative">
        <input aria-label="Where to or what?" className="input border-transparent" placeholder="Where to? Try “Diani”, “safari”, “SUV”…" value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} autoComplete="off" />
        {open && sugg.length > 0 && (
          <ul className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl bg-white py-1 text-sm shadow-2xl ring-1 ring-sand-200">
            {sugg.slice(0, 7).map((s, i) => (
              <li key={i}><button type="button" className="block w-full px-4 py-2 text-left hover:bg-sand-100" onClick={() => { setQ(s.label); submit(null, s.label); }}>{s.label}<span className="text-ink-500"> · {s.hint}</span></button></li>
            ))}
          </ul>
        )}
      </div>
      <select aria-label="Type" className="input border-transparent" value={sector} onChange={(e) => setSector(e.target.value)}>
        <option value="">Anything</option>
        {Object.entries(SECTORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
      </select>
      <input aria-label="From" type="date" className="input border-transparent" value={start} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setStart(e.target.value)} />
      <input aria-label="To" type="date" className="input border-transparent" value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} />
      <input aria-label="Guests" type="number" min="1" max="50" className="input border-transparent" placeholder="Guests" value={guests} onChange={(e) => setGuests(e.target.value)} />
      <button className="btn-primary">Search</button>
    </form>
  );
}
