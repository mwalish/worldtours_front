import React, { useState } from 'react';
import { Empty, ErrorBox, PageLoader, Pager, Stars, Textarea } from '../../components/ui';
import { api } from '../../lib/api';
import { fmtDate } from '../../lib/format';
import { useAsync, useLoad } from '../../lib/hooks';

function Review({ r, onDone }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const { busy, error, run } = useAsync();
  return (
    <article className="card space-y-2 p-5">
      <div className="flex items-center justify-between"><p className="font-semibold">{r.listing_title}</p><Stars value={r.rating} /></div>
      <p className="text-xs text-ink-500">{r.author} · {fmtDate(r.created_at)}</p>
      {r.title && <p className="font-semibold">{r.title}</p>}<p className="text-sm">{r.body}</p>
      {r.company_response ? <div className="rounded-xl bg-sand-100 p-3 text-sm"><p className="text-xs font-semibold uppercase text-ink-500">Your response</p>{r.company_response}</div> : open ? (
        <div className="space-y-2"><ErrorBox message={error} /><Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Thank them, address concerns, stay professional." />
          <div className="flex gap-2"><button className="btn-primary btn-sm" disabled={busy || !text.trim()} onClick={() => run(async () => { await api.manage.respond(r.id, text); onDone(); })}>Post response</button><button className="btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button></div></div>
      ) : <button className="btn-ghost btn-sm" onClick={() => setOpen(true)}>Respond</button>}
    </article>
  );
}

export default function Reviews() {
  const [page, setPage] = useState(1);
  const [unanswered, setUnanswered] = useState(false);
  const res = useLoad(() => api.manage.reviews({ page, unanswered: unanswered ? 1 : undefined }), [page, unanswered]);
  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={unanswered} onChange={(e) => { setUnanswered(e.target.checked); setPage(1); }} /> Needs a response</label>
      {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} /> : res.data.results.length === 0 ? <Empty title="No reviews here">Reviews appear after guests complete a booking.</Empty> : (
        <>{res.data.results.map((r) => <Review key={r.id} r={r} onDone={res.reload} />)}<Pager data={res.data} page={page} onPage={setPage} /></>
      )}
    </div>
  );
}
