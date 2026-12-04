import React from 'react';
import { Link } from 'react-router-dom';
import { Badge, Empty, ErrorBox, PageHeader, PageLoader, Stars } from '../../components/ui';
import { api } from '../../lib/api';
import { money } from '../../lib/format';
import { useAsync, useLoad } from '../../lib/hooks';
import { sectorOf } from '../../lib/sectors';
import { SectorIcon } from '../../components/Icon';

export default function Listings() {
  const res = useLoad(() => api.manage.listings(), []);
  const { run, error } = useAsync();
  const list = res.data?.results ?? res.data ?? [];
  const toggle = (l) => run(async () => { await api.manage.updateListing(l.id, { status: l.status === 'published' ? 'draft' : 'published' }); res.reload(); });
  return (
    <div>
      <PageHeader title="Listings" actions={<Link to="new" className="btn-primary btn-sm">New listing</Link>} />
      <ErrorBox message={error || res.error} />
      {res.loading ? <PageLoader /> : list.length === 0 ? <Empty title="No listings yet" action={<Link to="new" className="btn-dark btn-sm">Create your first</Link>}>Add photos, prices and availability, then publish.</Empty> : (
        <div className="space-y-3">{list.map((l) => { const s = sectorOf(l.sector); return (
          <div key={l.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-4">
              {l.cover_image ? <img src={l.cover_image} alt="" className="h-14 w-20 rounded-xl object-cover" /> : <span className="grid h-14 w-20 place-items-center rounded-xl bg-clay-100 text-2xl text-clay"><SectorIcon sector={l.sector} /></span>}
              <div><p className="font-semibold">{l.title}</p><p className="text-sm text-ink-500">{l.city} · {money(l.base_price, l.currency)} <Stars value={l.rating_avg} count={l.rating_count} /></p></div></div>
            <div className="flex items-center gap-2"><Badge status={l.status === 'published' ? 'confirmed' : 'pending'}>{l.status}</Badge>
              <button className="btn-ghost btn-sm" onClick={() => toggle(l)}>{l.status === 'published' ? 'Unpublish' : 'Publish'}</button>
              <Link to={`${l.id}`} className="btn-dark btn-sm">Edit</Link></div>
          </div>); })}</div>
      )}
    </div>
  );
}
