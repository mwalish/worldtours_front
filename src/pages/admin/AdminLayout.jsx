import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Shell from '../../components/Shell';
import { useAuth } from '../../lib/auth';
import { PageHeader } from '../../components/ui';
import { Page } from '../../lib/motion';

// Super Admin: everything. Support agent: only the support desk and review moderation.
const SUPER = [
  { items: [{ to: '/admin', label: 'Overview', icon: 'speedometer2', end: true }] },
  { label: 'Network', items: [{ to: '/admin/companies', label: 'Partners', icon: 'buildings' }, { to: '/admin/users', label: 'Users & roles', icon: 'people' }, { to: '/admin/sectors', label: 'Sectors', icon: 'grid-3x3-gap' }] },
  { label: 'Money', items: [{ to: '/admin/money', label: 'Payments & payouts', icon: 'cash-stack' }] },
  { label: 'Help', items: [{ to: '/admin/support', label: 'Support desk', icon: 'headset' }] },
  { label: 'System', items: [{ to: '/admin/settings', label: 'Settings', icon: 'sliders' }, { to: '/admin/audit', label: 'Audit log', icon: 'journal-text' }] },
];
const SUPPORT_ONLY = [{ label: 'Help', items: [{ to: '/admin/support', label: 'Support desk', icon: 'headset', end: false }] }];

const HEADERS = {
  '/admin/money': ['Payments & payouts', 'Payments, refunds and partner payouts.'],
  '/admin/sectors': ['Sectors', 'Names, taglines and commission for each part of the marketplace.'],
  '/admin/support': ['Support desk', 'Help travelers and partners with their questions and problems.'],
};

export default function AdminLayout() {
  const { isAdmin } = useAuth();
  const { pathname } = useLocation();
  if (!isAdmin && pathname !== '/admin/support' && !pathname.startsWith('/admin/support/')) return <Navigate to="/admin/support" replace />;
  return (
    <Shell groups={isAdmin ? SUPER : SUPPORT_ONLY}>
      <Page key={pathname}>
        {HEADERS[pathname] && <PageHeader eyebrow={isAdmin ? 'Super Admin' : 'Support'} title={HEADERS[pathname][0]} subtitle={HEADERS[pathname][1]} />}
        <Outlet />
      </Page>
    </Shell>
  );
}
