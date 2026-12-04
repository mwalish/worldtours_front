import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Badge, Empty, ErrorBox, Field, Input, Notice, PageLoader, Select, Textarea } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { fmtDateTime } from '../lib/format';
import { useAsync, useLoad } from '../lib/hooks';

function TicketForm({ onCreated, booking }) {
  const [f, setF] = useState({ subject: '', category: booking ? 'booking' : 'other', message: '', booking: booking ?? '' });
  const { busy, error, run } = useAsync();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); run(async () => { onCreated(await api.createTicket({ ...f, booking: f.booking || undefined })); setF({ ...f, subject: '', message: '' }); }); }}>
      <h2 className="text-xl font-bold">Contact support</h2><ErrorBox message={error} />
      <Field label="Subject"><Input required value={f.subject} onChange={set('subject')} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Topic"><Select value={f.category} onChange={set('category')}>{[['booking', 'Booking'], ['payment', 'Payment'], ['dispute', 'Dispute'], ['account', 'Account'], ['listing_report', 'Report a listing'], ['other', 'Other']].map(([c, l]) => <option key={c} value={c}>{l}</option>)}</Select></Field>
        <Field label="Booking reference"><Input placeholder="WT-XXXXXX" value={f.booking} onChange={set('booking')} /></Field>
      </div>
      <Field label="How can we help?"><Textarea required value={f.message} onChange={set('message')} /></Field>
      <button className="btn-primary" disabled={busy}>Send</button>
    </form>
  );
}

function Tickets() {
  const res = useLoad(() => api.tickets(), []);
  const [open, setOpen] = useState(null);
  const detail = useLoad(() => (open ? api.ticket(open) : Promise.resolve(null)), [open], { enabled: !!open });
  const [reply, setReply] = useState('');
  const { run, error } = useAsync();
  const list = res.data?.results ?? res.data ?? [];
  if (res.loading) return <PageLoader />;
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold">Your tickets</h2><ErrorBox message={res.error || error} />
      {list.length === 0 ? <Empty title="No tickets yet" /> : list.map((t) => (
        <div key={t.id} className="card p-4">
          <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(open === t.id ? null : t.id)}><span className="font-semibold">{t.subject}</span><Badge status={t.status === 'closed' ? 'expired' : t.status === 'resolved' ? 'confirmed' : 'pending'}>{t.status}</Badge></button>
          {open === t.id && detail.data && (
            <div className="mt-3 space-y-2 border-t border-sand-200 pt-3">
              {(detail.data.messages ?? []).map((m) => <div key={m.id} className={`rounded-xl p-3 text-sm ${m.from_staff ? 'bg-sand-100' : 'bg-clay-100'}`}><p className="text-xs text-ink-500">{m.from_staff ? 'Support' : 'You'} · {fmtDateTime(m.created_at)}</p>{m.body}</div>)}
              {t.status !== 'closed' && <div className="flex gap-2"><Input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply…" /><button className="btn-dark btn-sm" disabled={!reply.trim()} onClick={() => run(async () => { await api.ticketReply(t.id, reply); setReply(''); detail.reload(); })}>Send</button></div>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function Support() {
  const { user } = useAuth();
  const loc = useLocation();
  const faqs = useLoad(() => api.faqs(), []);
  const [created, setCreated] = useState(false);
  const [key, setKey] = useState(0);
  const items = faqs.data?.results ?? faqs.data ?? [];
  return (
    <div className="container-page max-w-4xl space-y-10 py-10">
      <div><h1 className="text-4xl font-bold">Help centre</h1><p className="mt-1 text-ink-500">Answers first, then a human if you need one.</p></div>
      <section aria-labelledby="faq"><h2 id="faq" className="mb-3 text-xl font-bold">Common questions</h2>
        {faqs.loading ? <PageLoader /> : items.length === 0 ? <Empty title="No FAQs published yet" /> : <div className="space-y-2">{items.map((q) => (
          <details key={q.id} className="card group p-4"><summary className="cursor-pointer font-semibold">{q.question}</summary><p className="mt-2 whitespace-pre-line text-sm text-ink-700">{q.answer}</p></details>))}</div>}
      </section>
      {user ? (
        <>
          {created && <Notice tone="ok">Ticket sent. We'll reply here and by notification.</Notice>}
          <TicketForm booking={loc.state?.booking} onCreated={() => { setCreated(true); setKey((k) => k + 1); }} />
          <Tickets key={key} />
        </>
      ) : <Notice>Sign in to contact support or follow a ticket.</Notice>}
    </div>
  );
}
