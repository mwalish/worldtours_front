import React from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import Shell from '../../components/Shell';
import { Badge, Notice, PageHeader, Select } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { COMPANY_KEY } from '../../lib/config';
import { Page } from '../../lib/motion';
import { store } from '../../lib/storage';

export const useCompany = () => {
  const { companies } = useAuth();
  const id = Number(store.get(COMPANY_KEY)) || companies[0]?.company;
  return companies.find((c) => c.company === id) ?? companies[0];
};

// What this person's role in THIS company lets them see (the server enforces the same rules).
function menuFor(role) {
  const manager = role === 'manager' || role === 'owner';
  return [{
    label: 'Your business',
    items: [
      ...(manager ? [{ to: '/provider', label: 'Overview', icon: 'grid-1x2', end: true }] : []),
      { to: '/provider/bookings', label: 'Bookings', icon: 'receipt' },
      { to: '/provider/listings', label: 'Listings & photos', icon: 'images' },
      ...(manager ? [{ to: '/provider/earnings', label: 'Earnings', icon: 'cash-stack' }] : []),
      { to: '/provider/reviews', label: 'Reviews', icon: 'star' },
      { to: '/provider/inbox', label: 'Inbox', icon: 'chat-dots' },
      ...(manager ? [{ to: '/provider/settings', label: 'Business settings', icon: 'gear' }] : []),
    ],
  }];
}

// Pages without their own header get one here
const HEADERS = {
  '/provider': ['Overview', 'How your business is doing.'],
  '/provider/bookings': ['Bookings', 'Confirm, decline and complete bookings made on your listings.'],
  '/provider/earnings': ['Earnings', 'What you have earned, and payouts.'],
  '/provider/reviews': ['Reviews', 'What guests say about you. Replying builds trust.'],
  '/provider/settings': ['Business settings', 'Your profile, team and verification documents.'],
};

export default function ProviderLayout() {
  const { companies, supporting, exitSupport, isAdmin } = useAuth();
  const company = useCompany();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const manager = company.role === 'manager' || company.role === 'owner';
  if (!manager && pathname === '/provider') return <Navigate to="/provider/bookings" replace />;   // staff have no overview

  const context = (
    <div className="rounded-2xl border border-sand-200 bg-white p-3.5 shadow-card">
      <p className="truncate text-sm font-semibold">{company.name}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-500">
        <Badge status={company.status === 'approved' ? 'confirmed' : company.status === 'pending' ? 'pending' : 'cancelled'}>{company.status}</Badge>
        <span className="capitalize">{company.role}</span>
      </div>
      {companies.length > 1 && !supporting && (
        <Select aria-label="Company" className="mt-3 !py-1.5 text-xs" value={company.company} onChange={(e) => { store.set(COMPANY_KEY, e.target.value); window.location.reload(); }}>
          {companies.map((c) => <option key={c.company} value={c.company}>{c.name}</option>)}
        </Select>
      )}
      {!isAdmin && <Link to="/become-a-partner" className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-clay hover:underline"><Icon name="plus-circle" /> Add another business</Link>}
    </div>
  );

  const banner = supporting && (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-clay/20 bg-clay-100 px-4 py-2.5 text-sm text-clay-600 sm:px-8" role="status">
      <span className="flex items-center gap-2"><Icon name="life-preserver" /> <b>Support mode.</b> You are working inside {supporting.name} as the Super Admin. Changes are recorded in the audit log.</span>
      <button className="btn-ghost btn-sm" onClick={() => { exitSupport(); nav('/admin/companies'); }}>Exit support mode</button>
    </div>
  );

  return (
    <Shell groups={menuFor(company.role)} context={context} top={banner}>
      {company.status !== 'approved' && !supporting && (
        <div className="mb-6"><Notice tone="warn">{company.status === 'pending' ? 'Your application is being reviewed. You can prepare listings now; they go live once approved.' : `This company is ${company.status}. Contact support.`}</Notice></div>
      )}
      <Page key={`${company.company}-${pathname}`}>
        {HEADERS[pathname] && <PageHeader eyebrow={company.name} title={HEADERS[pathname][0]} subtitle={HEADERS[pathname][1]} />}
        <Outlet key={company.company} />
      </Page>
    </Shell>
  );
}
