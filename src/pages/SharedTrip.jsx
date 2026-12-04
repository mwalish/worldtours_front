import React from 'react';
import { useParams } from 'react-router-dom';
import { ErrorBox, PageLoader } from '../components/ui';
import { api } from '../lib/api';
import { fmtDate } from '../lib/format';
import { useLoad } from '../lib/hooks';
import { sectorOf } from '../lib/sectors';
import { SectorIcon } from '../components/Icon';

export default function SharedTrip() {
  const { token } = useParams();
  const res = useLoad(() => api.sharedTrip(token), [token]);
  if (res.loading) return <PageLoader />;
  if (res.error) return <div className="container-page py-12"><ErrorBox message="This itinerary isn't shared any more." /></div>;
  const t = res.data;
  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="text-4xl font-bold">{t.title}</h1>
      <p className="text-ink-500">{t.destination} · {fmtDate(t.start_date)} – {fmtDate(t.end_date)} · shared by {t.owner}</p>
      <ul className="mt-6 space-y-2">{t.items.map((it, i) => <li key={i} className="card flex items-center gap-3 p-4"><span className="text-xl text-clay"><SectorIcon sector={it.kind} /></span><span><b>{it.title}</b><span className="block text-xs text-ink-500">{fmtDate(it.day)}</span></span></li>)}</ul>
    </div>
  );
}
