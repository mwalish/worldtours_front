import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { priceOf } from '../lib/format';
import { Item, Stagger } from '../lib/motion';
import { sectorOf, unitLabel } from '../lib/sectors';
import { Icon, SectorIcon } from './Icon';
import { Stars } from './ui';

export function Heart({ listing, className = '' }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [fav, setFav] = useState(!!listing.is_favorite);
  const [busy, setBusy] = useState(false);
  const toggle = async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!user) return nav('/login', { state: { from: `/listings/${listing.id}` } });
    if (busy) return;
    setBusy(true);
    const next = !fav;
    setFav(next); // optimistic
    try { await (next ? api.addFavorite(listing.id) : api.removeFavorite(listing.id)); } catch { setFav(!next); } finally { setBusy(false); }
  };
  return (
    <button onClick={toggle} aria-pressed={fav} aria-label={fav ? 'Remove from saved' : 'Save'}
      className={`grid h-9 w-9 place-items-center rounded-full bg-white/90 text-base shadow-card backdrop-blur transition duration-200 hover:scale-110 ${fav ? 'text-clay' : 'text-ink-500 hover:text-clay'} ${className}`}>
      <Icon name={fav ? 'heart-fill' : 'heart'} />
    </button>
  );
}

export default function ListingCard({ listing: l }) {
  const s = sectorOf(l.sector);
  return (
    <m.div whileHover={{ y: -4 }} transition={{ duration: 0.25 }} className="h-full">
      <Link to={`/listings/${l.id}`} className="group card flex h-full flex-col overflow-hidden transition-shadow duration-300 hover:shadow-lift">
        <div className="relative aspect-[4/3] overflow-hidden bg-sand-100">
          {l.cover_image
            ? <img src={l.cover_image} alt={l.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105" />
            : <div className="grid h-full w-full place-items-center bg-gradient-to-br from-sand-100 to-sand-200 text-4xl text-ink-300"><SectorIcon sector={l.sector} /></div>}
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-ink backdrop-blur"><SectorIcon sector={l.sector} className="text-clay" /> {s.label}</span>
          <Heart listing={l} className="absolute right-3 top-3" />
          {l.is_featured && <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-medium text-sand backdrop-blur"><Icon name="stars" /> Featured</span>}
        </div>
        <div className="flex flex-1 flex-col space-y-1 p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 font-sans text-base font-semibold">{l.title}</h3>
            <Stars value={l.rating_avg} count={l.rating_count} />
          </div>
          <p className="flex items-center gap-1.5 text-sm text-ink-500"><Icon name="geo-alt" className="text-xs" /> {l.city}{l.country ? `, ${l.country}` : ''}{l.subtitle ? ` · ${l.subtitle}` : ''}</p>
          <p className="!mt-auto pt-3 text-sm">
            <span className="text-base font-semibold">{Number(l.base_price) > 0 ? priceOf(l) : 'Free to book'}</span>
            {Number(l.base_price) > 0 && <span className="text-ink-500"> {unitLabel(l.price_unit)}</span>}
            {l.instant_book && <span className="ml-2 inline-flex items-center gap-1 text-xs font-medium text-clay"><Icon name="lightning-charge-fill" /> Instant</span>}
          </p>
        </div>
      </Link>
    </m.div>
  );
}

export const CardGrid = ({ items }) => (
  <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" gap={0.05}>
    {items.map((l) => <Item key={l.id} className="h-full"><ListingCard listing={l} /></Item>)}
  </Stagger>
);
