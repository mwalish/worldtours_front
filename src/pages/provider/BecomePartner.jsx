import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorBox, Field, Input, Notice, PageHeader, Select, Textarea } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { COMPANY_KEY } from '../../lib/config';
import { useAsync } from '../../lib/hooks';
import { SECTORS } from '../../lib/sectors';
import { store } from '../../lib/storage';

export default function BecomePartner() {
  const { user, refreshUser } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', sector: 'stay', email: user.email, phone: user.phone ?? '', country: 'KE', city: '', tagline: '', description: '' });
  const { busy, error, run } = useAsync();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="container-page max-w-2xl py-10">
      <PageHeader title="List your business" subtitle="Tell us about it. Our team reviews every application, usually within a couple of days." />
      <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); run(async () => { const c = await api.registerCompany(f); store.set(COMPANY_KEY, String(c.id)); await refreshUser(); nav('/provider'); }); }}>
        <ErrorBox message={error} />
        <Field label="Business name"><Input required value={f.name} onChange={set('name')} /></Field>
        <Field label="What do you offer?"><Select value={f.sector} onChange={set('sector')}>{Object.entries(SECTORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Business email"><Input type="email" required value={f.email} onChange={set('email')} /></Field>
          <Field label="Phone"><Input type="tel" required value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Country code" hint="2 letters, e.g. KE"><Input required maxLength={2} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value.toUpperCase() })} /></Field>
          <Field label="City"><Input required value={f.city} onChange={set('city')} /></Field>
        </div>
        <Field label="One-line pitch"><Input maxLength={160} value={f.tagline} onChange={set('tagline')} /></Field>
        <Field label="About"><Textarea value={f.description} onChange={set('description')} /></Field>
        <Notice>You'll be the owner and can invite managers and staff later. Verification documents can be uploaded after you apply.</Notice>
        <button className="btn-primary" disabled={busy}>Submit application</button>
      </form>
    </div>
  );
}
