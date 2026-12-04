import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { CURRENCIES } from '../lib/config';
import { useSite } from '../lib/site';
import { Icon } from './Icon';
import { cx } from './ui';

const SECTOR_LINKS = [['stay', 'Stays', 'building'], ['transport', 'Transport', 'car-front'], ['activity', 'Activities', 'compass'], ['local', 'Local', 'cup-hot']];

export function Brand({ light = false }) {
  const { site } = useSite();
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-clay text-white shadow-card"><Icon name="globe-europe-africa" /></span>
      <span className={cx('font-display text-xl font-semibold tracking-tight', light ? 'text-white' : 'text-ink')}>{site.site_name}</span>
    </span>
  );
}

function CurrencySwitch() {
  const { currency, setCurrency } = useAuth();
  return (
    <select aria-label="Currency" value={currency} onChange={(e) => { setCurrency(e.target.value); window.location.reload(); }}
      className="cursor-pointer rounded-full border border-sand-200 bg-white px-2.5 py-1.5 text-xs font-medium text-ink-700 transition hover:border-ink/25 focus:outline-none focus:ring-4 focus:ring-clay/15">
      {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
    </select>
  );
}

function Bell() {
  const { user } = useAuth();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    const load = () => api.notificationCount().then((d) => alive && setN(d.count)).catch(() => {});
    load();
    const id = setInterval(load, 60000);
    return () => { alive = false; clearInterval(id); };
  }, [user]);
  return (
    <Link to="/account/notifications" aria-label={`Notifications${n ? `, ${n} unread` : ''}`} className="relative grid h-9 w-9 place-items-center rounded-full text-ink-700 transition hover:bg-ink/5">
      <Icon name="bell" />
      {n > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-clay px-1 text-[10px] font-bold text-white">{n > 9 ? '9+' : n}</span>}
    </Link>
  );
}

function UserMenu() {
  const { user, logout, isAdmin, isSupport, isPartner } = useAuth();
  const { site } = useSite();
  const nav = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => { setOpen(false); }, [loc.pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link to="/login" className="btn btn-sm text-ink hover:bg-ink/5">Sign in</Link>
        <Link to="/register" className="btn-primary btn-sm">Join</Link>
      </div>
    );
  }
  const item = 'flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-ink-700 transition hover:bg-sand-100 hover:text-ink';
  return (
    <div className="relative flex items-center gap-1" ref={box}>
      <Bell />
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="Account menu"
        className="grid h-9 w-9 place-items-center rounded-full bg-clay text-sm font-semibold uppercase text-white shadow-card transition hover:bg-clay-600">{user.username?.[0] ?? '?'}</button>
      <AnimatePresence>
        {open && (
          <m.div role="menu" initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
            className="absolute right-0 top-12 z-40 w-64 rounded-2xl border border-sand-200 bg-white p-2 shadow-lift">
            <div className="px-3 py-2">
              <p className="truncate text-sm font-medium">{user.username}</p>
              <p className="truncate text-xs text-ink-500">{user.email}</p>
              <span className="chip mt-2 bg-clay-100 text-clay-600">{user.role_label ?? user.role}</span>
            </div>
            <hr className="my-1 border-sand-200" />
            {isAdmin && <Link className={item} to="/admin"><Icon name="speedometer2" /> Super Admin dashboard</Link>}
            {isSupport && <Link className={item} to="/admin/support"><Icon name="headset" /> Support desk</Link>}
            {isPartner && <Link className={item} to="/provider"><Icon name="shop" /> Provider dashboard</Link>}
            {!isAdmin && !isSupport && !isPartner && site.allow_partner_applications && <Link className={item} to="/become-a-partner"><Icon name="plus-circle" /> List your business</Link>}
            <Link className={item} to="/account/bookings"><Icon name="receipt" /> My bookings</Link>
            <Link className={item} to="/account/saved"><Icon name="heart" /> Saved</Link>
            <Link className={item} to="/account/trips"><Icon name="map" /> Trips</Link>
            <Link className={item} to="/account/messages"><Icon name="chat-dots" /> Messages</Link>
            <Link className={item} to="/account/profile"><Icon name="person-gear" /> Profile & settings</Link>
            <Link className={item} to="/support"><Icon name="life-preserver" /> Help & support</Link>
            <hr className="my-1 border-sand-200" />
            <button className={cx(item, 'w-full text-red-700 hover:text-red-700')} onClick={async () => { await logout(); nav('/'); }}><Icon name="box-arrow-right" /> Sign out</button>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  const { site } = useSite();
  const [mobile, setMobile] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); setMobile(false); }, [pathname]);
  const link = ({ isActive }) => cx('flex items-center gap-2 rounded-full px-3.5 py-2 text-sm transition-colors duration-200', isActive ? 'bg-ink/5 font-medium text-ink' : 'text-ink-500 hover:text-ink');
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sand">Skip to content</a>
      {site.announcement && <div className="bg-ink px-4 py-2 text-center text-xs text-sand" role="status"><Icon name="megaphone" className="mr-2" />{site.announcement}</div>}
      <header className="sticky top-0 z-30 border-b border-sand-200/80 bg-sand/80 backdrop-blur-xl">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link to="/" aria-label={`${site.site_name} home`}><Brand /></Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {SECTOR_LINKS.map(([k, label, icon]) => <NavLink key={k} to={`/search?sector=${k}`} className={link}><Icon name={icon} className="text-clay" /> {label}</NavLink>)}
            <NavLink to="/plan" className={link}><Icon name="map" className="text-clay" /> Trip planner</NavLink>
          </nav>
          <div className="flex items-center gap-2">
            <CurrencySwitch />
            <UserMenu />
            <button className="grid h-9 w-9 place-items-center rounded-full text-lg text-ink-700 transition hover:bg-ink/5 lg:hidden" aria-label="Menu" aria-expanded={mobile} onClick={() => setMobile((o) => !o)}>
              <Icon name={mobile ? 'x-lg' : 'list'} />
            </button>
          </div>
        </div>
        <AnimatePresence>
          {mobile && (
            <m.nav aria-label="Mobile" className="overflow-hidden border-t border-sand-200 bg-sand lg:hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
              <div className="container-page grid gap-1 py-3 sm:grid-cols-2">
                {SECTOR_LINKS.map(([k, label, icon]) => <NavLink key={k} to={`/search?sector=${k}`} className={link}><Icon name={icon} className="text-clay" /> {label}</NavLink>)}
                <NavLink to="/plan" className={link}><Icon name="map" className="text-clay" /> Trip planner</NavLink>
              </div>
            </m.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="main" className="flex-1"><Outlet /></main>

      <footer className="border-t border-sand-200 bg-sand-100/60">
        <div className="container-page grid gap-10 py-14 text-sm md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Brand />
            <p className="mt-4 max-w-xs text-ink-500">{site.tagline}</p>
            {(site.support_email || site.support_phone) && (
              <div className="mt-4 space-y-1 text-ink-500">
                {site.support_email && <a className="block transition hover:text-ink" href={`mailto:${site.support_email}`}><Icon name="envelope" className="mr-2" />{site.support_email}</a>}
                {site.support_phone && <a className="block transition hover:text-ink" href={`tel:${site.support_phone}`}><Icon name="telephone" className="mr-2" />{site.support_phone}</a>}
              </div>
            )}
          </div>
          <div className="space-y-2.5">
            <p className="font-sans text-sm font-semibold">Explore</p>
            <Link className="block text-ink-500 transition hover:text-ink" to="/search">Everything</Link>
            <Link className="block text-ink-500 transition hover:text-ink" to="/plan">Trip planner</Link>
            <Link className="block text-ink-500 transition hover:text-ink" to="/support">Help centre</Link>
          </div>
          <div className="space-y-2.5">
            <p className="font-sans text-sm font-semibold">Partners</p>
            {site.allow_partner_applications && <Link className="block text-ink-500 transition hover:text-ink" to="/become-a-partner">List your business</Link>}
            <Link className="block text-ink-500 transition hover:text-ink" to="/provider">Provider dashboard</Link>
          </div>
        </div>
        <div className="border-t border-sand-200 py-5 text-center text-xs text-ink-500">© {new Date().getFullYear()} {site.site_name}. All rights reserved.</div>
      </footer>
    </div>
  );
}
