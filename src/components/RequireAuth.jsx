import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Empty } from './ui';

const Denied = ({ title, children }) => <div className="container-page py-20"><div className="mx-auto max-w-lg"><Empty icon="shield-lock" title={title}>{children}</Empty></div></div>;

// <RequireAuth>                 any signed-in user
// <RequireAuth role="admin">    Super Admin only
// <RequireAuth role="staff">    Super Admin or Support agent (tickets, reviews)
// <RequireAuth provider>        members of a company (or the Super Admin while supporting one)
// The API enforces the same rules; this only keeps people out of pages that would show errors.
export default function RequireAuth({ children, role, provider }) {
  const { user, isAdmin, isStaff, companies, supporting } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (role === 'admin' && !isAdmin) return <Denied title="Super Admin only">This area is only for the Super Admin.</Denied>;
  if (role === 'staff' && !isStaff) return <Denied title="Staff only">You don't have access to this area.</Denied>;
  if (provider) {
    if (isAdmin && !supporting) return <Navigate to="/admin/companies" replace state={{ hint: 'Choose a company to support.' }} />;
    if (!isAdmin && companies.length === 0) return <Navigate to="/become-a-partner" replace />;
  }
  return children;
}
