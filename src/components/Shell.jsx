import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import { useAuth } from '../lib/auth';
import { Brand } from './Layout';
import { Icon } from './Icon';
import { cx } from './ui';

const initials = (s = '') => s.trim().slice(0, 2).toUpperCase() || '?';

function Nav({ groups, onNavigate }) {
  return (
    <nav className="flex-1 space-y-6 overflow-y-auto" aria-label="Dashboard">
      {groups.map((g, i) => (
        <div key={i}>
          {g.label && <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-300">{g.label}</p>}
          <ul className="space-y-1">
            {g.items.map((it) => (
              <li key={it.to}>
                <NavLink to={it.to} end={it.end} onClick={onNavigate} className={({ isActive }) => cx('side-link', isActive && 'side-link-active')}>
                  <Icon name={it.icon} className="text-base" /> {it.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Person() {
  const { user, logout } = useAuth();
  return (
    <div className="mt-4 flex items-center gap-3 rounded-2xl border border-sand-200 bg-white p-3 shadow-card">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-clay-100 text-sm font-semibold text-clay">{initials(user.username)}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{user.username}</p>
        <p className="truncate text-xs text-ink-500">{user.role_label ?? user.role}</p>
      </div>
      <Link to="/" className="rounded-lg p-2 text-ink-500 transition hover:bg-sand-100 hover:text-ink" aria-label="Back to the site"><Icon name="box-arrow-up-right" /></Link>
      <button className="rounded-lg p-2 text-ink-500 transition hover:bg-sand-100 hover:text-red-700" aria-label="Sign out" onClick={() => logout().then(() => { window.location.href = '/'; })}><Icon name="box-arrow-right" /></button>
    </div>
  );
}

// Sidebar layout for the signed-in dashboards (partners, Super Admin, support).
//  groups: [{ label?, items: [{ to, label, icon, end? }] }]   top: optional content above the page (banners)
export default function Shell({ groups, context, top, children }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="min-h-screen bg-sand-100/50 lg:grid lg:grid-cols-[17rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sand">Skip to content</a>
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-sand-200 bg-sand p-5 lg:flex">
        <Link to="/" className="mb-6 px-1" aria-label="Home"><Brand /></Link>
        {context && <div className="mb-6">{context}</div>}
        <Nav groups={groups} />
        <Person />
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-sand-200 bg-sand/85 px-4 backdrop-blur-xl lg:hidden">
          <Link to="/" aria-label="Home"><Brand /></Link>
          <button className="grid h-9 w-9 place-items-center rounded-full text-lg transition hover:bg-ink/5" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Icon name="list" /></button>
        </header>
        <AnimatePresence>
          {open && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <m.div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
              <m.aside role="dialog" aria-modal="true" aria-label="Menu" className="absolute inset-y-0 left-0 flex w-72 flex-col bg-sand p-5 shadow-lift"
                initial={{ x: -288 }} animate={{ x: 0 }} exit={{ x: -288 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
                <div className="mb-6 flex items-center justify-between px-1"><Brand /><button className="rounded-lg p-2 transition hover:bg-ink/5" aria-label="Close menu" onClick={() => setOpen(false)}><Icon name="x-lg" /></button></div>
                {context && <div className="mb-6">{context}</div>}
                <Nav groups={groups} onNavigate={() => setOpen(false)} />
                <Person />
              </m.aside>
            </div>
          )}
        </AnimatePresence>
        {top}
        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 lg:py-12">{children}</main>
      </div>
    </div>
  );
}
