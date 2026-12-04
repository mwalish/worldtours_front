import React from 'react';
import { ErrorBox, Notice, PageLoader } from '../../components/ui';
import { api } from '../../lib/api';
import { useAsync, useLoad } from '../../lib/hooks';

export default function Sectors() {
  const res = useLoad(() => api.admin.sectors(), []);
  const { run, error } = useAsync();
  const list = res.data?.results ?? res.data ?? [];
  const patch = (s, body) => run(async () => { await api.admin.updateSector(s.id, body); res.reload(); });
  if (res.loading) return <PageLoader />;
  return (
    <div className="space-y-4"><ErrorBox message={error || res.error} />
      <Notice>Switching a sector off hides its listings and stops new bookings. Commission here is the default; a company can have its own override.</Notice>
      <div className="grid gap-4 sm:grid-cols-2">{list.map((s) => (
        <div key={s.id} className="card space-y-3 p-5"><div className="flex items-center justify-between"><h2 className="text-lg font-bold" style={{ color: s.accent_color }}>{s.name}</h2>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.is_active} onChange={(e) => patch(s, { is_active: e.target.checked })} /> Active</label></div>
          <label className="block text-xs font-semibold uppercase text-ink-500">Commission %
            <input className="input mt-1" type="number" min="0" max="60" step="0.5" defaultValue={s.commission_percent} onBlur={(e) => e.target.value !== String(s.commission_percent) && patch(s, { commission_percent: e.target.value })} /></label>
          <label className="block text-xs font-semibold uppercase text-ink-500">Tagline
            <input className="input mt-1" defaultValue={s.tagline} maxLength={160} onBlur={(e) => e.target.value !== s.tagline && patch(s, { tagline: e.target.value })} /></label>
        </div>))}</div>
    </div>
  );
}
