import React, { useState } from 'react';
import { ErrorBox, Field, Input, Notice, PageLoader, Select, Table, Textarea } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { CURRENCIES } from '../../lib/config';
import { fmtDate, titleCase } from '../../lib/format';
import { useAsync, useLoad } from '../../lib/hooks';
import { useCompany } from './ProviderLayout';

function Profile({ company }) {
  const { refreshUser } = useAuth();
  const res = useLoad(() => api.manage.companies(), []);
  const c = (res.data?.results ?? res.data ?? []).find((x) => x.id === company.company);
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState('');
  const { busy, error, run } = useAsync();
  if (!c) return <PageLoader />;
  const v = f ?? { name: c.name, tagline: c.tagline ?? '', description: c.description ?? '', email: c.email ?? '', phone: c.phone ?? '', website: c.website ?? '', city: c.city ?? '', address: c.address ?? '', default_currency: c.default_currency ?? 'USD' };
  const set = (k) => (e) => setF({ ...v, [k]: e.target.value });
  const canEdit = ['owner', 'manager'].includes(company.role);
  return (
    <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.manage.updateCompany(c.id, v); await refreshUser(); setMsg('Saved.'); }); }}>
      <h2 className="text-lg font-bold">Business profile</h2><ErrorBox message={error} />{msg && <Notice tone="ok">{msg}</Notice>}
      <Field label="Name"><Input value={v.name} onChange={set('name')} disabled={!canEdit} /></Field>
      <Field label="Tagline"><Input value={v.tagline} onChange={set('tagline')} disabled={!canEdit} /></Field>
      <Field label="About"><Textarea value={v.description} onChange={set('description')} disabled={!canEdit} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Email"><Input value={v.email} onChange={set('email')} disabled={!canEdit} /></Field><Field label="Phone"><Input value={v.phone} onChange={set('phone')} disabled={!canEdit} /></Field>
        <Field label="Website"><Input value={v.website} onChange={set('website')} disabled={!canEdit} /></Field><Field label="City"><Input value={v.city} onChange={set('city')} disabled={!canEdit} /></Field>
        <Field label="Address"><Input value={v.address} onChange={set('address')} disabled={!canEdit} /></Field>
        <Field label="Default currency"><Select value={v.default_currency} onChange={set('default_currency')} disabled={!canEdit}>{CURRENCIES.map((x) => <option key={x}>{x}</option>)}</Select></Field>
      </div>
      {canEdit ? <button className="btn-primary" disabled={busy}>Save</button> : <p className="text-xs text-ink-500">Only owners and managers can edit the profile.</p>}
    </form>
  );
}

function Team({ company }) {
  const res = useLoad(() => api.manage.members(company.company), [company.company]);
  const [f, setF] = useState({ user_email: '', role: 'staff' });
  const { busy, error, run } = useAsync();
  const rows = res.data?.results ?? res.data ?? [];
  const owner = company.role === 'owner';
  return (
    <section className="space-y-3"><h2 className="text-lg font-bold">Team</h2><ErrorBox message={error || res.error} />
      <Table rows={rows} empty="No members." columns={[
        { key: 'username', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'role', label: 'Role', render: (r) => titleCase(r.role) },
        { key: 'x', label: '', className: 'text-right', render: (r) => owner && <button className="text-xs text-red-700 underline" onClick={() => window.confirm(`Remove ${r.username}?`) && run(async () => { await api.manage.removeMember(company.company, r.id); res.reload(); })}>Remove</button> },
      ]} />
      {owner && (
        <form className="card flex flex-wrap items-end gap-3 p-4" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.manage.addMember(company.company, f); setF({ user_email: '', role: 'staff' }); res.reload(); }); }}>
          <Field label="Email of an existing WorldTours user" className="min-w-64 flex-1"><Input type="email" required value={f.user_email} onChange={(e) => setF({ ...f, user_email: e.target.value })} /></Field>
          <Field label="Role"><Select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="staff">Staff</option><option value="manager">Manager</option><option value="owner">Owner</option></Select></Field>
          <button className="btn-dark" disabled={busy}>Add</button>
        </form>
      )}
      <p className="text-xs text-ink-500">Staff handle bookings. Managers also edit listings, see earnings and cancel. Owners manage the team.</p>
    </section>
  );
}

function Promos() {
  const res = useLoad(() => api.manage.promos(), []);
  const [f, setF] = useState({ code: '', discount_type: 'percent', value: '', usage_limit: '' });
  const { busy, error, run } = useAsync();
  const rows = res.data?.results ?? res.data ?? [];
  return (
    <section className="space-y-3"><h2 className="text-lg font-bold">Promo codes</h2><ErrorBox message={error || res.error} />
      <Table rows={rows} empty="No promo codes." columns={[
        { key: 'code', label: 'Code', render: (r) => <b className="font-mono">{r.code}</b> },
        { key: 'value', label: 'Discount', render: (r) => (r.discount_type === 'percent' ? `${r.value}%` : `${r.value} ${r.currency}`) },
        { key: 'used_count', label: 'Used', render: (r) => `${r.used_count}${r.usage_limit ? ` / ${r.usage_limit}` : ''}` },
        { key: 'ends_at', label: 'Ends', render: (r) => fmtDate(r.ends_at) || '—' },
        { key: 'x', label: '', className: 'text-right', render: (r) => <button className="text-xs underline" onClick={() => run(async () => { await api.manage.updatePromo(r.id, { is_active: !r.is_active }); res.reload(); })}>{r.is_active ? 'Disable' : 'Enable'}</button> },
      ]} />
      <form className="card grid gap-3 p-4 sm:grid-cols-5" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.manage.createPromo({ ...f, usage_limit: f.usage_limit || null, currency: f.discount_type === 'fixed' ? 'USD' : '' }); setF({ code: '', discount_type: 'percent', value: '', usage_limit: '' }); res.reload(); }); }}>
        <Field label="Code"><Input required value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} /></Field>
        <Field label="Type"><Select value={f.discount_type} onChange={(e) => setF({ ...f, discount_type: e.target.value })}><option value="percent">Percent off</option><option value="fixed">Fixed off (USD)</option></Select></Field>
        <Field label="Value"><Input required type="number" min="1" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></Field>
        <Field label="Max uses"><Input type="number" min="1" value={f.usage_limit} onChange={(e) => setF({ ...f, usage_limit: e.target.value })} /></Field>
        <button className="btn-dark self-end" disabled={busy}>Create</button>
      </form>
    </section>
  );
}

function Calendar() {
  const [url, setUrl] = useState('');
  const { busy, error, run } = useAsync();
  return (
    <section className="space-y-3"><h2 className="text-lg font-bold">Calendar sync</h2><ErrorBox message={error} />
      <p className="text-sm text-ink-500">Subscribe to your confirmed bookings in Google or Apple Calendar.</p>
      {url ? <p className="break-all rounded-xl bg-sand-100 p-3 text-xs">{url}</p> : <button className="btn-ghost btn-sm" disabled={busy} onClick={() => run(async () => setUrl((await api.manage.calendarLink()).url))}>Get iCal link</button>}
    </section>
  );
}

export default function Settings() {
  const company = useCompany();
  return <div className="max-w-4xl space-y-10"><Profile company={company} /><Team company={company} /><Promos /><Calendar /></div>;
}
