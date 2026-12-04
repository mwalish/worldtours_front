import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Empty, ErrorBox, PageHeader, PageLoader, Pager, Tabs } from '../../components/ui';
import { api } from '../../lib/api';
import { fmtDate, money } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { sectorOf } from '../../lib/sectors';
import { SectorIcon } from '../../components/Icon';

export default function Bookings() {
  const [when, setWhen] = useState('upcoming');
  const [page, setPage] = useState(1);
  const res = useLoad((s) => api.bookings({ when, page }, s), [when, page]);
  return (
    <div>
      <PageHeader title="My bookings" actions={<Link to="/search" className="btn-primary btn-sm">Book something</Link>} />
      <Tabs value={when} onChange={(v) => { setWhen(v); setPage(1); }} tabs={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past & cancelled' }]} />
      {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} onRetry={res.reload} /> : res.data.results.length === 0 ? (
        <Empty title={when === 'upcoming' ? 'No upcoming bookings' : 'Nothing here yet'} action={<Link to="/search" className="btn-dark btn-sm">Explore</Link>}>When you book, it shows up here with its status and payment.</Empty>
      ) : (
        <>
          <div className="space-y-3">{res.data.results.map((b) => { const s = sectorOf(b.sector); return (
            <Link key={b.reference} to={`/bookings/${b.reference}`} className="card flex flex-wrap items-center justify-between gap-3 p-4 transition hover:bg-sand-100">
              <div className="flex items-center gap-4"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-clay-100 text-xl text-clay"><SectorIcon sector={b.sector} /></span>
                <div><p className="font-semibold">{b.title}</p><p className="text-sm text-ink-500">{fmtDate(b.start_date)}{b.end_date && b.end_date !== b.start_date ? ` → ${fmtDate(b.end_date)}` : ''} · {b.reference}</p></div></div>
              <div className="flex items-center gap-3"><Badge status={b.status}>{b.status_label}</Badge>{b.can_pay && <Badge status="pending">Pay now</Badge>}<span className="font-bold">{money(b.total, b.currency)}</span></div>
            </Link>); })}</div>
          <Pager data={res.data} page={page} onPage={setPage} />
        </>
      )}
    </div>
  );
}
