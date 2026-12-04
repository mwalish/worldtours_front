import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import RequireAuth from './components/RequireAuth';
import { PageLoader } from './components/ui';
import Home from './pages/Home';
import Search from './pages/Search';
import ListingDetail from './pages/ListingDetail';
import { Login, Register, Forgot, ResetPassword, VerifyEmail } from './pages/Auth';
import Booking from './pages/Booking';
import Support from './pages/Support';
import Planner from './pages/Planner';
import SharedTrip from './pages/SharedTrip';

const AccountLayout = lazy(() => import('./pages/account/AccountLayout'));
const Bookings = lazy(() => import('./pages/account/Bookings'));
const Saved = lazy(() => import('./pages/account/Saved'));
const Trips = lazy(() => import('./pages/account/Trips'));
const Messages = lazy(() => import('./pages/account/Messages'));
const Notifications = lazy(() => import('./pages/account/Notifications'));
const Profile = lazy(() => import('./pages/account/Profile'));
const BecomePartner = lazy(() => import('./pages/provider/BecomePartner'));
const ProviderLayout = lazy(() => import('./pages/provider/ProviderLayout'));
const POverview = lazy(() => import('./pages/provider/Overview'));
const PListings = lazy(() => import('./pages/provider/Listings'));
const PListingEdit = lazy(() => import('./pages/provider/ListingEdit'));
const PBookings = lazy(() => import('./pages/provider/Bookings'));
const PEarnings = lazy(() => import('./pages/provider/Earnings'));
const PReviews = lazy(() => import('./pages/provider/Reviews'));
const PInbox = lazy(() => import('./pages/provider/Inbox'));
const PSettings = lazy(() => import('./pages/provider/Settings'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AOverview = lazy(() => import('./pages/admin/Overview'));
const ACompanies = lazy(() => import('./pages/admin/Companies'));
const AUsers = lazy(() => import('./pages/admin/Users'));
const AMoney = lazy(() => import('./pages/admin/Money'));
const ASupport = lazy(() => import('./pages/admin/Tickets'));
const ASectors = lazy(() => import('./pages/admin/Sectors'));
const ASettings = lazy(() => import('./pages/admin/Settings'));
const AAudit = lazy(() => import('./pages/admin/Audit'));

const guard = (el, props) => <RequireAuth {...props}>{el}</RequireAuth>;

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="search" element={<Search />} />
          <Route path="listings/:id" element={<ListingDetail />} />
          <Route path="plan" element={<Planner />} />
          <Route path="support" element={<Support />} />
          <Route path="trips/shared/:token" element={<SharedTrip />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<Forgot />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="verify-email" element={<VerifyEmail />} />
          <Route path="bookings/:reference" element={guard(<Booking />)} />

          <Route path="account" element={guard(<AccountLayout />)}>
            <Route index element={<Navigate to="bookings" replace />} />
            <Route path="bookings" element={<Bookings />} />
            <Route path="saved" element={<Saved />} />
            <Route path="trips" element={<Trips />} />
            <Route path="messages" element={<Messages />} />
            <Route path="messages/:id" element={<Messages />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="profile" element={<Profile />} />
          </Route>

          <Route path="become-a-partner" element={guard(<BecomePartner />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>

        {/* dashboards: their own sidebar layout, outside the public site header/footer */}
        <Route path="provider" element={guard(<ProviderLayout />, { provider: true })}>
          <Route index element={<POverview />} />
          <Route path="listings" element={<PListings />} />
          <Route path="listings/new" element={<PListingEdit />} />
          <Route path="listings/:id" element={<PListingEdit />} />
          <Route path="bookings" element={<PBookings />} />
          <Route path="earnings" element={<PEarnings />} />
          <Route path="reviews" element={<PReviews />} />
          <Route path="inbox" element={<PInbox />} />
          <Route path="inbox/:id" element={<PInbox />} />
          <Route path="settings" element={<PSettings />} />
        </Route>

        {/* Super Admin: everything. Support agent: only the support desk (the layout redirects them there). */}
        <Route path="admin" element={guard(<AdminLayout />, { role: 'staff' })}>
          <Route index element={guard(<AOverview />, { role: 'admin' })} />
          <Route path="companies" element={guard(<ACompanies />, { role: 'admin' })} />
          <Route path="users" element={guard(<AUsers />, { role: 'admin' })} />
          <Route path="money" element={guard(<AMoney />, { role: 'admin' })} />
          <Route path="support" element={<ASupport />} />
          <Route path="sectors" element={guard(<ASectors />, { role: 'admin' })} />
          <Route path="settings" element={guard(<ASettings />, { role: 'admin' })} />
          <Route path="audit" element={guard(<AAudit />, { role: 'admin' })} />
        </Route>
      </Routes>
    </Suspense>
  );
}
