import React from 'react';
import { Link } from 'react-router-dom';
import { m } from 'framer-motion';
import { Icon, SectorIcon } from '../components/Icon';
import { CardGrid } from '../components/ListingCard';
import SearchBar from '../components/SearchBar';
import { ErrorBox, PageLoader } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { money } from '../lib/format';
import { useLoad } from '../lib/hooks';
import { ease, Item, Page, Reveal, Stagger } from '../lib/motion';
import { SECTORS } from '../lib/sectors';
import { useSite } from '../lib/site';

export default function Home() {
  const { user, currency } = useAuth();
  const { site } = useSite();
  const sectors = useLoad((s) => api.sectors(s), []);
  const dest = useLoad((s) => api.destinations(s), []);
  const recs = useLoad((s) => (user ? api.recommendations(s) : api.trending({}, s)), [user?.id, currency]);
  const counts = Object.fromEntries((sectors.data ?? []).map((x) => [x.sector, x]));

  return (
    <Page>
      {/* ---------- hero ---------- */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-32 h-[32rem] w-[32rem] rounded-full bg-clay-100 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 h-[24rem] w-[24rem] rounded-full bg-sand-200/80 blur-3xl" aria-hidden="true" />
        <div className="container-page relative py-16 sm:py-24">
          <Stagger inView={false} gap={0.09}>
            <Item><span className="inline-flex items-center gap-2 rounded-full border border-sand-200 bg-white px-3.5 py-1.5 text-xs font-medium text-ink-500 shadow-card"><Icon name="geo-alt" className="text-clay" /> Stays · Rides · Experiences · Local</span></Item>
            <Item><h1 className="mt-6 max-w-3xl text-5xl font-medium leading-[1.04] sm:text-6xl lg:text-7xl">Plan the whole trip in <span className="text-clay">one place</span>.</h1></Item>
            <Item><p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-500">Book a beach villa, the car to get there, a sunrise safari and dinner after. Pay once, travel easy.</p></Item>
            <Item><div className="mt-9 max-w-5xl"><SearchBar /></div></Item>
          </Stagger>
          <m.ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-ink-500" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7, duration: 0.6, ease }}>
            {[['shield-check', 'Verified partners'], ['credit-card-2-front', 'One secure payment'], ['arrow-repeat', 'Clear cancellation rules']].map(([i, t]) => <li key={t} className="flex items-center gap-2"><Icon name={i} className="text-clay" /> {t}</li>)}
          </m.ul>
        </div>
      </section>

      <div className="container-page space-y-20 pb-20 pt-4">
        {/* ---------- sectors ---------- */}
        <section aria-labelledby="sec">
          <Reveal className="mb-8"><p className="eyebrow mb-2">Everything in one place</p><h2 id="sec" className="text-3xl font-medium sm:text-4xl">What are you booking?</h2></Reveal>
          <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" gap={0.06}>
            {Object.entries(SECTORS).map(([key, s]) => {
              const live = counts[key];
              return (
                <Item key={key} className="h-full">
                  <Link to={`/search?sector=${key}`} className="card card-hover group flex h-full flex-col p-6">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-clay-100 text-xl text-clay transition-colors duration-300 group-hover:bg-clay group-hover:text-white"><SectorIcon sector={key} /></span>
                    <h3 className="mt-5 text-xl font-medium">{live?.name ?? s.label}</h3>
                    <p className="mt-1 flex-1 text-sm text-ink-500">{live?.tagline || 'Browse and book'}</p>
                    <p className="mt-4 flex items-center justify-between text-xs font-medium text-ink-500">
                      <span>{live ? `${live.listing_count} available` : ''}</span>
                      <Icon name="arrow-right" className="text-base text-clay transition-transform duration-200 group-hover:translate-x-1" />
                    </p>
                  </Link>
                </Item>
              );
            })}
          </Stagger>
        </section>

        {/* ---------- destinations ---------- */}
        {dest.data?.length > 0 && (
          <section aria-labelledby="dest">
            <Reveal className="mb-8"><p className="eyebrow mb-2">Inspiration</p><h2 id="dest" className="text-3xl font-medium sm:text-4xl">Popular destinations</h2></Reveal>
            <Stagger className="grid grid-cols-2 gap-4 md:grid-cols-4" gap={0.05}>
              {dest.data.slice(0, 8).map((d) => (
                <Item key={`${d.city}-${d.country}`}>
                  <Link to={`/search?q=${encodeURIComponent(d.city)}`} className="group relative block aspect-[4/5] overflow-hidden rounded-3xl bg-sand-200 shadow-card transition-shadow duration-300 hover:shadow-lift">
                    {d.cover_image && <img src={d.cover_image} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
                    <div className="absolute bottom-0 p-5 text-white">
                      <p className="font-display text-2xl font-medium">{d.city}</p>
                      <p className="text-xs text-white/80">{d.listing_count} places · from {money(d.from_price_usd, 'USD')}</p>
                    </div>
                  </Link>
                </Item>
              ))}
            </Stagger>
          </section>
        )}

        {/* ---------- recommendations ---------- */}
        <section aria-labelledby="rec">
          <Reveal className="mb-8 flex items-end justify-between gap-4">
            <div><p className="eyebrow mb-2">{user ? 'For you' : 'Popular'}</p><h2 id="rec" className="text-3xl font-medium sm:text-4xl">{user ? 'Picked for you' : 'Trending now'}</h2></div>
            <Link to="/search" className="btn-ghost btn-sm">See all <Icon name="arrow-right" /></Link>
          </Reveal>
          {recs.loading ? <PageLoader /> : recs.error ? <ErrorBox message={recs.error} onRetry={recs.reload} /> : <CardGrid items={recs.data ?? []} />}
        </section>

        {/* ---------- for partners ---------- */}
        {site.allow_partner_applications && (
          <Reveal>
            <section className="relative overflow-hidden rounded-4xl bg-ink px-8 py-12 text-sand sm:px-14 sm:py-16">
              <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-clay/40 blur-3xl" aria-hidden="true" />
              <div className="relative grid items-center gap-8 md:grid-cols-[1.5fr_1fr]">
                <div>
                  <p className="eyebrow mb-3 !text-sand/70">For businesses</p>
                  <h2 className="text-3xl font-medium text-white sm:text-4xl">Run a hotel, fleet, tour or restaurant?</h2>
                  <p className="mt-3 max-w-xl text-sand/75">List with {site.site_name}. Manage listings and photos, bookings, payouts and reviews from one dashboard that shows only your own business.</p>
                </div>
                <div className="md:text-right"><Link to="/become-a-partner" className="btn bg-white text-ink hover:bg-sand-100">Become a partner <Icon name="arrow-right" /></Link></div>
              </div>
            </section>
          </Reveal>
        )}
      </div>
    </Page>
  );
}
