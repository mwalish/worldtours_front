import React, { useState } from 'react';
import { Badge, ErrorBox, Input, Modal, PageLoader, Pager, Select, Table } from '../../components/ui';
import { api } from '../../lib/api';
import { fmtDateTime, titleCase } from '../../lib/format';
import { useAsync, useLoad } from '../../lib/hooks';

const tone = (s) => (s === 'closed' ? 'expired' : s === 'resolved' ? 'confirmed' : 'pending');

function Ticket({ id, onClose, onChanged }) {
  const res = useLoad(() => api.admin.ticket(id), [id]);
  const [body, setBody] = useState('');
  const { busy, error, run } = useAsync();
  const t = res.data;
  return (
    <Modal open onClose={onClose} title={t?.subject ?? 'Ticket'} wide>
      {!t ? <PageLoader /> : (
        <div className="space-y-3 text-sm"><ErrorBox message={error} />
          <p><Badge status={tone(t.status)}>{t.status}</Badge> · {titleCase(t.category)} · {t.user_name}{t.booking ? ` · ${t.booking}` : ''}</p>
          <div className="max-h-72 space-y-2 overflow-y-auto">{(t.messages ?? []).map((m) => <div key={m.id} className={`rounded-xl p-3 ${m.is_internal ? 'bg-amber-50' : m.from_staff ? 'bg-sand-100' : 'bg-clay-100'}`}><p className="text-xs text-ink-500">{m.author_name}{m.is_internal ? ' (internal note)' : ''} · {fmtDateTime(m.created_at)}</p>{m.body}</div>)}</div>
          <div className="flex gap-2"><Input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Reply to the customer…" /><button className="btn-primary btn-sm" disabled={busy || !body.trim()} onClick={() => run(async () => { await api.admin.ticketReply(id, body); setBody(''); res.reload(); onChanged(); })}>Send</button></div>
        </div>
      )}
    </Modal>
  );
}

export default function Tickets() {
  const [status, setStatus] = useState('open');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const res = useLoad(() => api.admin.tickets({ status, page }), [status, page]);
  return (
    <div className="space-y-4">
      <Select aria-label="Status" className="!w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All</option>{['open', 'pending', 'resolved', 'closed'].map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</Select>
      {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} /> : <>
        <Table onRow={(r) => setOpen(r.id)} empty="No tickets." rows={res.data.results} columns={[
          { key: 'subject', label: 'Subject', render: (r) => <b>{r.subject}</b> }, { key: 'category', label: 'Topic', render: (r) => titleCase(r.category) },
          { key: 'user_name', label: 'From' }, { key: 'priority', label: 'Priority', render: (r) => titleCase(r.priority) },
          { key: 'status', label: 'Status', render: (r) => <Badge status={tone(r.status)}>{r.status}</Badge> }]} />
        <Pager data={res.data} page={page} onPage={setPage} /></>}
      {open && <Ticket id={open} onClose={() => setOpen(null)} onChanged={res.reload} />}
    </div>
  );
}
