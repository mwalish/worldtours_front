import React from 'react';
import { Link } from 'react-router-dom';
import { Empty, ErrorBox, PageHeader, PageLoader } from '../../components/ui';
import { api } from '../../lib/api';
import { fmtDateTime } from '../../lib/format';
import { useLoad } from '../../lib/hooks';

export default function Notifications() {
  const res = useLoad(() => api.notifications(), []);
  const list = res.data?.results ?? res.data ?? [];
  const unread = list.some((n) => !n.read_at);
  // notification links are written for the web app: /bookings/WT-1, /provider/bookings/..., /admin/...
  const href = (u) => (u && u.startsWith('/') ? u : null);
  return (
    <div>
      <PageHeader title="Notifications" actions={unread && <button className="btn-ghost btn-sm" onClick={async () => { await api.markAllNotifications(); res.reload(); }}>Mark all read</button>} />
      {res.loading ? <PageLoader /> : res.error ? <ErrorBox message={res.error} /> : list.length === 0 ? <Empty title="You're all caught up" /> : (
        <ul className="space-y-2">{list.map((n) => {
          const body = <><p className="font-semibold">{n.title}</p>{n.body && <p className="text-sm text-ink-500">{n.body}</p>}<p className="mt-1 text-xs text-ink-300">{fmtDateTime(n.created_at)}</p></>;
          const cls = `card block p-4 ${n.read_at ? 'opacity-70' : 'border-l-4 border-l-clay'}`;
          return <li key={n.id}>{href(n.url) ? <Link to={n.url} className={cls} onClick={() => !n.read_at && api.markNotifications([n.id]).catch(() => {})}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
        })}</ul>
      )}
    </div>
  );
}
