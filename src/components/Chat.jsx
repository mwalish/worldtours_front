import React, { useEffect, useRef, useState } from 'react';
import { ErrorBox, Spinner, cx } from './ui';
import { fmtDateTime } from '../lib/format';
import { useAsync } from '../lib/hooks';

// Message thread. `load(afterId)` -> messages (oldest first); `send(body)` -> posts. Polls every 6s.
export default function Chat({ conversationId, load, send, mine }) {
  const [msgs, setMsgs] = useState(null);
  const [text, setText] = useState('');
  const { busy, error, run } = useAsync();
  const end = useRef(null);
  const last = useRef(0);

  useEffect(() => {
    let alive = true;
    setMsgs(null); last.current = 0;
    const pull = async (initial) => {
      try {
        const rows = await load(initial ? undefined : last.current || undefined);
        const list = rows.results ?? rows;
        if (!alive) return;
        if (initial) setMsgs(list);
        else if (list.length) setMsgs((m) => [...(m ?? []), ...list.filter((x) => !(m ?? []).some((y) => y.id === x.id))]);
      } catch { if (alive && initial) setMsgs([]); }
    };
    pull(true);
    const id = setInterval(() => pull(false), 6000);
    return () => { alive = false; clearInterval(id); };
    // eslint-disable-next-line
  }, [conversationId]);

  useEffect(() => { if (msgs?.length) last.current = msgs[msgs.length - 1].id; end.current?.scrollIntoView({ block: 'end' }); }, [msgs]);

  const submit = (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    run(async () => {
      const m = await send(body);
      setText('');
      setMsgs((cur) => (cur?.some((x) => x.id === m.id) ? cur : [...(cur ?? []), m]));
    });
  };

  return (
    <div className="flex h-[60vh] flex-col">
      <div className="flex-1 space-y-2 overflow-y-auto rounded-2xl bg-sand-100 p-4" aria-live="polite">
        {msgs === null ? <Spinner /> : msgs.length === 0 ? <p className="text-sm text-ink-500">No messages yet.</p> : msgs.map((m) => (
          <div key={m.id} className={cx('flex', m.side === mine ? 'justify-end' : 'justify-start')}>
            <div className={cx('max-w-[80%] rounded-2xl px-4 py-2 text-sm', m.side === mine ? 'bg-ink text-sand' : 'bg-white')}>
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className={cx('mt-1 text-[10px]', m.side === mine ? 'text-sand/60' : 'text-ink-300')}>{fmtDateTime(m.created_at)}</p>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <ErrorBox message={error} />
      <form onSubmit={submit} className="mt-3 flex gap-2">
        <input className="input" value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} placeholder="Write a message…" aria-label="Message" />
        <button className="btn-primary" disabled={busy || !text.trim()}>Send</button>
      </form>
    </div>
  );
}
