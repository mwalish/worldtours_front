import React from 'react';
import { Link, useParams } from 'react-router-dom';
import Chat from './Chat';
import { Empty, ErrorBox, PageLoader, cx } from './ui';
import { fmtDateTime } from '../lib/format';
import { useLoad } from '../lib/hooks';

// side="traveler" | "company". `api` supplies conversations/messages/sendMessage. `base` is the route prefix.
export default function Inbox({ side, source, base }) {
  const { id } = useParams();
  const res = useLoad(() => source.conversations(), []);
  const list = res.data?.results ?? res.data ?? [];
  const active = list.find((c) => String(c.id) === id);
  const title = (c) => (side === 'traveler' ? c.company?.name : c.traveler?.username) ?? 'Conversation';
  return (
    <div className="grid gap-4 md:grid-cols-[320px_1fr]">
      <aside className={cx('space-y-2', id && 'hidden md:block')} aria-label="Conversations">
        {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} onRetry={res.reload} /> : list.length === 0 ? <Empty title="No conversations">{side === 'traveler' ? 'Use “Message host” on any listing or booking.' : 'Traveler questions will show up here.'}</Empty> : list.map((c) => (
          <Link key={c.id} to={`${base}/${c.id}`} className={cx('card block p-3 transition hover:bg-sand-100', String(c.id) === id && 'ring-2 ring-clay')}>
            <div className="flex items-center justify-between gap-2"><p className="truncate font-semibold">{title(c)}</p>{c.unread_count > 0 && <span className="chip bg-clay text-white">{c.unread_count}</span>}</div>
            <p className="truncate text-xs text-ink-500">{c.listing?.title ?? c.subject}</p>
            {c.last_message && <p className="mt-1 truncate text-sm">{c.last_message.body}</p>}
            <p className="mt-1 text-[10px] text-ink-300">{fmtDateTime(c.last_message_at)}</p>
          </Link>
        ))}
      </aside>
      <section className={cx(!id && 'hidden md:block')}>
        {active ? (
          <div className="card p-4">
            <div className="mb-3 flex items-center justify-between"><div><p className="font-semibold">{title(active)}</p><p className="text-xs text-ink-500">{active.listing?.title ?? active.subject}</p></div><Link to={base} className="text-sm text-ink-500 md:hidden">← Back</Link></div>
            <Chat conversationId={active.id} mine={side} load={(after) => source.messages(active.id, after)} send={(body) => source.sendMessage(active.id, body)} />
          </div>
        ) : <Empty title="Select a conversation" />}
      </section>
    </div>
  );
}
