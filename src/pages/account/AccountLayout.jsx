import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { cx } from '../../components/ui';

const links = [['bookings', 'Bookings'], ['saved', 'Saved'], ['trips', 'Trips'], ['messages', 'Messages'], ['notifications', 'Notifications'], ['profile', 'Profile']];

export default function AccountLayout() {
  return (
    <div className="container-page py-8">
      <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-sand-200" aria-label="Account">
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} className={({ isActive }) => cx('whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold', isActive ? 'border-clay text-ink' : 'border-transparent text-ink-500 hover:text-ink')}>{label}</NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
