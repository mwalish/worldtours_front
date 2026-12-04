import React, { useState } from 'react';
import { Icon } from '../../components/Icon';
import { Badge, ErrorBox, Field, Input, Modal, Notice, PageHeader, PageLoader, Pager, Select, Table } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { fmtDate } from '../../lib/format';
import { useAsync, useLoad } from '../../lib/hooks';

const ROLES = [['traveler', 'Traveler'], ['support', 'Support agent'], ['admin', 'Super Admin']];
const EMPTY = { username: '', email: '', password: '', phone: '', role: 'traveler' };

// Super Admin: create accounts, assign each person ONE platform role, disable accounts, reset passwords.
// (Partner staff get their company role from the company's team; partners are created in Partners.)
export default function Users() {
  const { user: me } = useAuth();
  const [f, setF] = useState({ search: '', role: '' });
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [note, setNote] = useState('');
  const res = useLoad(() => api.admin.users({ ...f, page }), [f.search, f.role, page]);
  const { run, error } = useAsync();
  const create = useAsync();
  const patch = (u, body, msg) => run(async () => { await api.admin.updateUser(u.id, body); setNote(msg ?? ''); res.reload(); });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const reset = (u) => {
    const password = window.prompt(`New password for ${u.username} (12+ characters, hard to guess):`);
    if (password) patch(u, { password }, `Password reset for ${u.username}. All their sessions were ended. Share the new password securely.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Super Admin" title="Users & roles" subtitle="Everyone has one platform role. Partner staff also get a company role from their company's team."
        actions={<button className="btn-primary" onClick={() => setCreating(true)}><Icon name="person-plus" /> Create account</button>} />
      <ErrorBox message={error} />
      {note && <Notice tone="ok">{note}</Notice>}
      <div className="flex flex-wrap gap-2">
        <Select aria-label="Role" className="!w-auto" value={f.role} onChange={(e) => { setF({ ...f, role: e.target.value }); setPage(1); }}><option value="">All roles</option>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
        <Input aria-label="Search" className="!w-64" placeholder="Search name or email, then Enter" onKeyDown={(e) => e.key === 'Enter' && (setF({ ...f, search: e.target.value }), setPage(1))} />
      </div>
      {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} /> : <>
        <Table rows={res.data.results} empty="No users." columns={[
          { key: 'username', label: 'Person', render: (r) => <div><b>{r.username}</b><p className="text-xs text-ink-500">{r.email}</p></div> },
          { key: 'role', label: 'Role', render: (r) => <Select aria-label={`Role for ${r.username}`} className="!w-auto !py-1.5 text-xs" value={r.role} disabled={r.id === me.id} onChange={(e) => patch(r, { role: e.target.value }, `${r.username} is now a ${ROLES.find((x) => x[0] === e.target.value)[1]}.`)}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select> },
          { key: 'companies', label: 'Works for', render: (r) => r.companies?.length ? r.companies.map((c) => `${c.name} (${c.role})`).join(', ') : <span className="text-ink-300">—</span> },
          { key: 'is_active', label: 'Status', render: (r) => <Badge status={r.is_active ? 'confirmed' : 'cancelled'}>{r.is_active ? 'Active' : 'Disabled'}</Badge> },
          { key: 'created_at', label: 'Joined', render: (r) => fmtDate(r.created_at) },
          { key: 'x', label: '', className: 'text-right', render: (r) => (
            <div className="flex justify-end gap-2">
              <button className="btn-ghost btn-sm" onClick={() => reset(r)}><Icon name="key" /> Reset password</button>
              {r.id !== me.id && <button className={r.is_active ? 'btn-danger btn-sm' : 'btn-ghost btn-sm'} onClick={() => patch(r, { is_active: !r.is_active }, `${r.username} is ${r.is_active ? 'disabled and signed out' : 'enabled again'}.`)}>{r.is_active ? 'Disable' : 'Enable'}</button>}
            </div>) }]} />
        <Pager data={res.data} page={page} onPage={setPage} /></>}

      <Modal open={creating} onClose={() => setCreating(false)} title="Create account">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); create.run(async () => { await api.admin.createUser(form); setCreating(false); setForm(EMPTY); setNote(`Account created for ${form.email}. They can sign in right away.`); res.reload(); }); }}>
          <ErrorBox message={create.error} />
          <Field label="Role"><Select value={form.role} onChange={set('role')}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Username"><Input required maxLength={50} value={form.username} onChange={set('username')} /></Field>
            <Field label="Phone"><Input type="tel" value={form.phone} onChange={set('phone')} /></Field>
          </div>
          <Field label="Email (their sign-in)"><Input type="email" required value={form.email} onChange={set('email')} /></Field>
          <Field label="Temporary password" hint="12+ characters. Share it securely."><Input type="text" required minLength={8} value={form.password} onChange={set('password')} /></Field>
          <Notice>To onboard a hotel, car rental or other business, use <b>Partners → Add a partner</b>: it creates the company and its owner together.</Notice>
          <button className="btn-primary w-full" disabled={create.busy}>Create account</button>
        </form>
      </Modal>
    </div>
  );
}
