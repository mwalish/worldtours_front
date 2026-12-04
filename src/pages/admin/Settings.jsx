import React, { useEffect, useState } from 'react';
import { ErrorBox, Field, Input, Notice, PageHeader, PageLoader, Spinner } from '../../components/ui';
import { api } from '../../lib/api';
import { useAsync, useLoad } from '../../lib/hooks';
import { useSite } from '../../lib/site';

// Super Admin: system-wide configuration.
export default function Settings() {
  const { refresh } = useSite();
  const res = useLoad(() => api.admin.settings(), []);
  const [f, setF] = useState(null);
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAsync();
  useEffect(() => { if (res.data) setF(res.data); }, [res.data]);
  if (res.loading || !f) return res.error ? <ErrorBox message={res.error} onRetry={res.reload} /> : <PageLoader />;
  const set = (k) => (e) => { setSaved(false); setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); };
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Super Admin" title="System settings" subtitle="Configuration for the whole platform. Only the Super Admin can change these." />
      <form className="card max-w-2xl space-y-5 p-6 sm:p-8" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.admin.updateSettings(f); setSaved(true); refresh(); }); }}>
        <ErrorBox message={error} />
        <Field label="Site name"><Input required maxLength={60} value={f.site_name} onChange={set('site_name')} /></Field>
        <Field label="Tagline" hint="Shown in the footer."><Input maxLength={200} value={f.tagline} onChange={set('tagline')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Support email"><Input type="email" value={f.support_email} onChange={set('support_email')} /></Field>
          <Field label="Support phone"><Input type="tel" value={f.support_phone} onChange={set('support_phone')} /></Field>
        </div>
        <Field label="Announcement banner" hint="Optional message shown at the top of every public page. Leave empty for none."><Input maxLength={300} value={f.announcement} onChange={set('announcement')} /></Field>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-sand-200 bg-sand p-4">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-[#14654f]" checked={f.allow_partner_applications === true || f.allow_partner_applications === 'true'} onChange={set('allow_partner_applications')} />
          <span><span className="block text-sm font-medium">Accept new partner applications</span><span className="text-xs text-ink-500">When off, the "List your business" form is closed. You can still add partners yourself.</span></span>
        </label>
        {saved && <Notice tone="ok">Settings saved.</Notice>}
        <button className="btn-primary" disabled={busy}>{busy ? <><Spinner /> Saving</> : 'Save settings'}</button>
      </form>
    </div>
  );
}
