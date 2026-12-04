import React, { useState } from 'react';
import { ErrorBox, Field, Input, Notice, PageHeader, Select } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { CURRENCIES } from '../../lib/config';
import { ACCESS_KEY, REFRESH_KEY } from '../../lib/config';
import { useAsync } from '../../lib/hooks';
import { store } from '../../lib/storage';

export default function Profile() {
  const { user, refreshUser, setCurrency } = useAuth();
  const [f, setF] = useState({ username: user.username, phone: user.phone ?? '', preferred_currency: user.preferred_currency || 'USD' });
  const [pw, setPw] = useState({ current_password: '', new_password: '' });
  const [msg, setMsg] = useState('');
  const a = useAsync();
  const b = useAsync();
  const c = useAsync();
  return (
    <div className="max-w-xl space-y-8">
      <PageHeader title="Profile" subtitle={user.email} />
      {!user.email_verified && (
        <Notice tone="warn">Your email isn't verified. <button className="font-semibold underline" onClick={() => c.run(async () => { await api.resendVerification(); setMsg('Verification email sent.'); })}>Resend link</button></Notice>
      )}
      {msg && <Notice tone="ok">{msg}</Notice>}
      <ErrorBox message={c.error} />
      <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); a.run(async () => { await api.updateMe(f); setCurrency(f.preferred_currency); await refreshUser(); setMsg('Profile saved.'); }); }}>
        <h2 className="text-lg font-bold">Details</h2><ErrorBox message={a.error} />
        <Field label="Name"><Input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></Field>
        <Field label="Phone"><Input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Preferred currency"><Select value={f.preferred_currency} onChange={(e) => setF({ ...f, preferred_currency: e.target.value })}>{CURRENCIES.map((x) => <option key={x}>{x}</option>)}</Select></Field>
        <button className="btn-primary" disabled={a.busy}>Save</button>
      </form>
      <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); b.run(async () => { const t = await api.changePassword(pw); if (t.access) { store.set(ACCESS_KEY, t.access); store.set(REFRESH_KEY, t.refresh); } setPw({ current_password: '', new_password: '' }); setMsg('Password changed.'); }); }}>
        <h2 className="text-lg font-bold">Password</h2><ErrorBox message={b.error} />
        <Field label="Current password"><Input type="password" autoComplete="current-password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} /></Field>
        <Field label="New password"><Input type="password" minLength={8} autoComplete="new-password" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} /></Field>
        <button className="btn-dark" disabled={b.busy || !pw.new_password}>Change password</button>
      </form>
    </div>
  );
}
