import React, { useState } from 'react';
import { Badge, ErrorBox, Field, Input, Notice, PageLoader, Select, Table, Tabs } from '../../components/ui';
import { api } from '../../lib/api';
import { fmtDateTime, money, titleCase } from '../../lib/format';
import { useAsync, useLoad } from '../../lib/hooks';

const rows = (d) => d?.results ?? d ?? [];

function Refunds() {
  const [status, setStatus] = useState('pending');
  const res = useLoad(() => api.admin.refunds({ status }), [status]);
  const { run, error } = useAsync();
  return (
    <div className="space-y-3"><ErrorBox message={error || res.error} />
      <Select aria-label="Status" className="!w-auto" value={status} onChange={(e) => setStatus(e.target.value)}><option value="pending">Pending</option><option value="processed">Processed</option><option value="failed">Failed</option><option value="">All</option></Select>
      {res.loading ? <PageLoader /> : <Table rows={rows(res.data)} empty="No refunds." columns={[
        { key: 'booking', label: 'Booking', render: (r) => <span className="font-mono text-xs">{r.booking_reference ?? r.booking}</span> },
        { key: 'amount', label: 'Amount', render: (r) => <b>{money(r.amount, r.currency)}</b> }, { key: 'reason', label: 'Reason' },
        { key: 'status', label: 'Status', render: (r) => <Badge status={r.status === 'processed' ? 'confirmed' : r.status === 'failed' ? 'cancelled' : 'pending'}>{r.status}</Badge> },
        { key: 'x', label: '', className: 'text-right', render: (r) => r.status === 'pending' && <button className="btn-dark btn-sm" onClick={() => window.confirm(`Mark ${money(r.amount, r.currency)} as refunded to the customer? Do this after sending the money.`) && run(async () => { await api.admin.processRefund(r.id); res.reload(); })}>Mark processed</button> }]} />}
      <Notice>Refunds are paid out through M-Pesa / Stripe / cash outside this screen. Mark them processed once the money has gone.</Notice>
    </div>
  );
}

function Payments() {
  const [status, setStatus] = useState('');
  const res = useLoad(() => api.admin.payments({ status }), [status]);
  return (
    <div className="space-y-3"><Select aria-label="Status" className="!w-auto" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All</option>{['pending', 'succeeded', 'failed', 'cancelled'].map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</Select>
      <ErrorBox message={res.error} />{res.loading ? <PageLoader /> : <Table rows={rows(res.data)} empty="No payments." columns={[
        { key: 'booking', label: 'Booking', render: (r) => <span className="font-mono text-xs">{r.booking}</span> }, { key: 'provider', label: 'Method', render: (r) => titleCase(r.provider) },
        { key: 'amount', label: 'Amount', render: (r) => money(r.amount, r.currency) }, { key: 'receipt', label: 'Receipt' },
        { key: 'status', label: 'Status', render: (r) => <Badge status={r.status === 'succeeded' ? 'confirmed' : r.status === 'pending' ? 'pending' : 'cancelled'}>{r.status}</Badge> },
        { key: 'created_at', label: 'When', render: (r) => fmtDateTime(r.created_at) }]} />}
    </div>
  );
}

function Payouts() {
  const res = useLoad(() => api.admin.payouts(), []);
  const companies = useLoad(() => api.admin.companies({ status: 'approved' }), []);
  const [f, setF] = useState({ company: '', currency: 'USD', method: 'M-Pesa', reference: '' });
  const { busy, error, run } = useAsync();
  return (
    <div className="space-y-4"><ErrorBox message={error || res.error} />
      <form className="card grid gap-3 p-4 sm:grid-cols-5" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.admin.createPayout(f); setF({ ...f, reference: '' }); res.reload(); }); }}>
        <Field label="Company" className="sm:col-span-2"><Select required value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })}><option value="">Choose…</option>{rows(companies.data).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Field label="Currency"><Input value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase() })} maxLength={3} /></Field>
        <Field label="Method"><Input value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })} /></Field>
        <Field label="Reference"><Input value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} /></Field>
        <button className="btn-dark sm:col-span-5 sm:w-fit" disabled={busy}>Pay out all available earnings</button>
      </form>
      {!res.loading && <Table rows={rows(res.data)} empty="No payouts yet." columns={[
        { key: 'company_name', label: 'Company' }, { key: 'amount', label: 'Amount', render: (r) => <b>{money(r.amount, r.currency)}</b> }, { key: 'method', label: 'Method' }, { key: 'reference', label: 'Reference' }, { key: 'created_at', label: 'Date', render: (r) => fmtDateTime(r.created_at) }]} />}
    </div>
  );
}

export default function Money() {
  const [tab, setTab] = useState('refunds');
  return (<div><Tabs value={tab} onChange={setTab} tabs={[{ value: 'refunds', label: 'Refunds' }, { value: 'payments', label: 'Payments' }, { value: 'payouts', label: 'Payouts' }]} />{tab === 'refunds' && <Refunds />}{tab === 'payments' && <Payments />}{tab === 'payouts' && <Payouts />}</div>);
}
