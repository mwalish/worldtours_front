import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, SectorIcon } from '../../components/Icon';
import { Badge, ErrorBox, Field, Input, Modal, Notice, PageHeader, PageLoader, Pager, Select, Table, Textarea } from '../../components/ui';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { fmtDate, titleCase } from '../../lib/format';
import { useAsync, useLoad } from '../../lib/hooks';
import { SECTORS } from '../../lib/sectors';

const tone = { approved: 'confirmed', pending: 'pending', rejected: 'cancelled', suspended: 'cancelled' };
const NEW = { name: '', sector: 'stay', email: '', phone: '', country: 'KE', city: '', tagline: '', description: '', owner_email: '', owner_name: '', owner_password: '' };

function Panel({ company, onClose, onChanged }) {
  const [reason, setReason] = useState('');
  const [commission, setCommission] = useState(company.commission_percent ?? '');
  const { busy, error, run } = useAsync();
  const { enterSupport } = useAuth();
  const nav = useNavigate();
  const act = (action, body) => run(async () => { await api.admin.companyAction(company.id, action, body); onChanged(); onClose(); });
  const support = () => { enterSupport(company); nav('/provider'); };
  return (
    <Modal open onClose={onClose} title={company.name} wide>
      <div className="space-y-4 text-sm"><ErrorBox message={error} />
        <p className="flex flex-wrap items-center gap-2"><Badge status={tone[company.status]}>{company.status}</Badge> {company.is_verified && <Badge status="confirmed">Verified</Badge>} <span className="text-ink-500">{titleCase(company.sector)} · {company.city}, {company.country}</span></p>
        <p>{company.email} · {company.phone}</p>{company.description && <p className="text-ink-700">{company.description}</p>}
        {company.status_reason && <p className="text-red-700">Reason: {company.status_reason}</p>}
        <div className="rounded-2xl bg-clay-100 p-4">
          <p className="mb-2 flex items-center gap-2 font-medium text-clay-600"><Icon name="life-preserver" /> Support this business</p>
          <p className="mb-3 text-xs text-ink-700">Open their dashboard to help: edit listings and photos, handle bookings, troubleshoot. Everything you change is recorded in the audit log.</p>
          <button className="btn-primary btn-sm" onClick={support}>Open their dashboard</button>
        </div>
        <Field label="Reason (required to reject or suspend)"><Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <div className="flex flex-wrap gap-2">
          {company.status === 'pending' && <><button className="btn-primary btn-sm" disabled={busy} onClick={() => act('approve')}>Approve</button><button className="btn-danger btn-sm" disabled={busy || !reason.trim()} onClick={() => act('reject', { reason })}>Reject</button></>}
          {company.status === 'approved' && <button className="btn-danger btn-sm" disabled={busy || !reason.trim()} onClick={() => act('suspend', { reason })}>Suspend</button>}
          {['suspended', 'rejected'].includes(company.status) && <button className="btn-primary btn-sm" disabled={busy} onClick={() => act('reinstate')}>Reinstate</button>}
          {company.status === 'approved' && <button className="btn-ghost btn-sm" disabled={busy} onClick={() => act(company.is_verified ? 'unverify' : 'verify')}>{company.is_verified ? 'Remove verified badge' : 'Mark verified'}</button>}
        </div>
        <div className="flex items-end gap-2 border-t border-sand-200 pt-3"><Field label="Commission override (%)" hint="Blank = sector default" className="w-48"><Input type="number" min="0" max="60" step="0.5" value={commission} onChange={(e) => setCommission(e.target.value)} /></Field>
          <button className="btn-dark btn-sm" disabled={busy} onClick={() => run(async () => { await api.admin.updateCompany(company.id, { commission_percent: commission === '' ? null : commission }); onChanged(); onClose(); })}>Save</button></div>
      </div>
    </Modal>
  );
}

// Super Admin onboards a partner directly: the company (approved at once) + its owner account.
function AddPartner({ onClose, onCreated }) {
  const [f, setF] = useState(NEW);
  const { busy, error, run } = useAsync();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal open onClose={onClose} title="Add a partner business" wide>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.admin.createCompany({ ...f, sectors: [f.sector] }); onCreated(); onClose(); }); }}>
        <ErrorBox message={error} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Business name"><Input required value={f.name} onChange={set('name')} /></Field>
          <Field label="What do they offer?"><Select value={f.sector} onChange={set('sector')}>{Object.entries(SECTORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select></Field>
          <Field label="Business email"><Input type="email" required value={f.email} onChange={set('email')} /></Field>
          <Field label="Phone"><Input type="tel" required value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Country code" hint="2 letters, e.g. KE"><Input required maxLength={2} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value.toUpperCase() })} /></Field>
          <Field label="City"><Input required value={f.city} onChange={set('city')} /></Field>
        </div>
        <Field label="One-line pitch"><Input maxLength={160} value={f.tagline} onChange={set('tagline')} /></Field>
        <div className="rounded-2xl border border-sand-200 p-4">
          <p className="mb-3 text-sm font-medium">Owner account</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Owner email"><Input type="email" required value={f.owner_email} onChange={set('owner_email')} /></Field>
            <Field label="Owner name" hint="If new"><Input maxLength={50} value={f.owner_name} onChange={set('owner_name')} /></Field>
            <Field label="Temporary password" hint="If new"><Input type="text" value={f.owner_password} onChange={set('owner_password')} /></Field>
          </div>
          <p className="mt-2 text-xs text-ink-500">If this email already has an account, that person becomes the owner. Otherwise an account is created with the password above.</p>
        </div>
        <Notice>The partner is approved immediately and can start adding listings and photos.</Notice>
        <button className="btn-primary w-full" disabled={busy}>Create partner</button>
      </form>
    </Modal>
  );
}

export default function Companies() {
  const [f, setF] = useState({ status: 'pending', q: '' });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const res = useLoad(() => api.admin.companies({ ...f, page }), [f.status, f.q, page]);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Super Admin" title="Partner businesses" subtitle="Review applications, onboard partners, and open any business's dashboard to help."
        actions={<button className="btn-primary" onClick={() => setAdding(true)}><Icon name="plus-lg" /> Add a partner</button>} />
      <div className="flex flex-wrap gap-2">
        <Select aria-label="Status" className="!w-auto" value={f.status} onChange={(e) => { setF({ ...f, status: e.target.value }); setPage(1); }}><option value="">All</option>{['pending', 'approved', 'rejected', 'suspended'].map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</Select>
        <Input aria-label="Search" className="!w-64" placeholder="Search name or email, then Enter" onKeyDown={(e) => e.key === 'Enter' && (setF({ ...f, q: e.target.value }), setPage(1))} />
      </div>
      {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} /> : <>
        <Table onRow={setOpen} empty="No companies match." rows={res.data.results} columns={[
          { key: 'name', label: 'Company', render: (r) => <span className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-clay-100 text-clay"><SectorIcon sector={r.sector} /></span><b>{r.name}</b></span> },
          { key: 'sector', label: 'Sector', render: (r) => titleCase(r.sector) },
          { key: 'city', label: 'Location', render: (r) => `${r.city}, ${r.country}` }, { key: 'status', label: 'Status', render: (r) => <Badge status={tone[r.status]}>{r.status}</Badge> },
          { key: 'created_at', label: 'Applied', render: (r) => fmtDate(r.created_at) }]} />
        <Pager data={res.data} page={page} onPage={setPage} /></>}
      {open && <Panel company={open} onClose={() => setOpen(null)} onChanged={res.reload} />}
      {adding && <AddPartner onClose={() => setAdding(false)} onCreated={() => { setF({ status: 'approved', q: '' }); res.reload(); }} />}
    </div>
  );
}
