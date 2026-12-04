import React, { useEffect } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { STATUS_STYLES } from '../lib/sectors';
import { titleCase } from '../lib/format';
import { ease } from '../lib/motion';
import { Icon } from './Icon';

export const cx = (...a) => a.filter(Boolean).join(' ');

export function Spinner({ className = '' }) {
  return <span role="status" aria-label="Loading" className={cx('inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent text-clay', className)} />;
}
export const PageLoader = () => <div className="flex justify-center py-24"><Spinner className="h-8 w-8" /></div>;

export function ErrorBox({ message, onRetry }) {
  if (!message) return null;
  return (
    <m.div role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease }}
      className="flex items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
      <span className="flex items-start gap-2.5"><Icon name="exclamation-triangle" className="mt-0.5" /> <span>{message}</span></span>
      {onRetry && <button className="font-semibold underline underline-offset-2" onClick={onRetry}>Retry</button>}
    </m.div>
  );
}

const TONES = {
  ok: ['bg-clay-100 text-clay-600', 'check2-circle'],
  warn: ['bg-amber-50 text-amber-900', 'exclamation-circle'],
  info: ['bg-sand-100 text-ink-700', 'info-circle'],
};
export const Notice = ({ children, tone = 'info' }) => {
  const [style, icon] = TONES[tone] ?? TONES.info;
  return <div role={tone === 'info' ? undefined : 'status'} className={cx('flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm', style)}><Icon name={icon} className="mt-0.5" /> <div>{children}</div></div>;
};

export function Empty({ title, children, action, icon = 'inbox' }) {
  return (
    <div className="rounded-2xl border border-dashed border-sand-300 bg-white/60 px-6 py-14 text-center">
      <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-sand-100 text-xl text-ink-500"><Icon name={icon} /></span>
      <p className="font-display text-lg font-medium">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-sm text-ink-500">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Field({ label, hint, error, children, className = '' }) {
  return (
    <label className={cx('block', className)}>
      {label && <span className="label">{label}</span>}
      {children}
      {hint && !error && <span className="mt-1.5 block text-xs text-ink-500">{hint}</span>}
      {error && <span className="mt-1.5 block text-xs text-red-700">{error}</span>}
    </label>
  );
}
export const Input = React.forwardRef(function Input(props, ref) { return <input ref={ref} {...props} className={cx('input', props.className)} />; });
export const Select = ({ children, ...p }) => <select {...p} className={cx('input', p.className)}>{children}</select>;
export const Textarea = (p) => <textarea rows={4} {...p} className={cx('input', p.className)} />;

export function Badge({ status, children }) {
  return <span className={cx('chip', STATUS_STYLES[status] ?? 'bg-sand-100 text-ink-700')}>{children ?? titleCase(status)}</span>;
}

export function Stars({ value = 0, count, size = 'text-sm' }) {
  const v = Number(value) || 0;
  if (!v && !count) return <span className="text-xs text-ink-500">New</span>;
  return (
    <span className={cx('inline-flex items-center gap-1 font-semibold', size)}>
      <Icon name="star-fill" className="text-[0.9em] text-clay" />{v.toFixed(1)}
      {count != null && <span className="font-normal text-ink-500">({count})</span>}
    </span>
  );
}

export function RatingInput({ value, onChange }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(n)} className={cx('text-2xl leading-none transition-transform duration-150 hover:scale-110', n <= value ? 'text-clay' : 'text-sand-300 hover:text-clay/60')}>
          <Icon name={n <= value ? 'star-fill' : 'star'} />
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, title, onClose, children, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <m.div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
          <m.div role="dialog" aria-modal="true" aria-label={title}
            className={cx('relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-lift sm:rounded-3xl sm:p-7', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}
            initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }} transition={{ duration: 0.25, ease }}>
            <div className="mb-5 flex items-start justify-between gap-4">
              <h2 className="text-2xl font-medium">{title}</h2>
              <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-ink-500 transition hover:bg-sand-100 hover:text-ink"><Icon name="x-lg" /></button>
            </div>
            {children}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

export function Pager({ data, page, onPage, pageSize = 12 }) {
  if (!data || (!data.next && !data.previous)) return null;
  const pages = Math.max(1, Math.ceil(data.count / pageSize));
  const shown = [...new Set([1, pages, ...Array.from({ length: 5 }, (_, i) => page - 2 + i)])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const base = 'grid h-9 min-w-9 place-items-center rounded-full px-3 text-sm transition-all duration-200';
  return (
    <nav className="mt-10 flex flex-wrap items-center justify-center gap-1.5" aria-label="Pagination">
      <button className={cx(base, 'text-ink-500 hover:bg-ink/5 hover:text-ink disabled:opacity-40')} disabled={!data.previous} onClick={() => onPage(page - 1)} aria-label="Previous page"><Icon name="chevron-left" /></button>
      {shown.map((n, i) => (
        <React.Fragment key={n}>
          {i > 0 && n - shown[i - 1] > 1 && <span className="px-1 text-ink-300" aria-hidden="true">…</span>}
          <button className={cx(base, n === page ? 'bg-ink font-medium text-sand shadow-card' : 'hover:bg-ink/5')} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>{n}</button>
        </React.Fragment>
      ))}
      <button className={cx(base, 'text-ink-500 hover:bg-ink/5 hover:text-ink disabled:opacity-40')} disabled={!data.next} onClick={() => onPage(page + 1)} aria-label="Next page"><Icon name="chevron-right" /></button>
    </nav>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-3xl font-medium sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-sm text-ink-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, icon }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-ink-500">{label}</p>
        {icon && <span className="grid h-9 w-9 place-items-center rounded-xl bg-clay-100 text-clay"><Icon name={icon} /></span>}
      </div>
      <p className="mt-2 font-display text-3xl font-medium">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
    </div>
  );
}

export function Table({ columns, rows, empty = 'Nothing here yet.', onRow }) {
  if (!rows?.length) return <Empty title={empty} />;
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-sand-200 bg-sand text-xs uppercase tracking-wider text-ink-500">
            <tr>{columns.map((c) => <th key={c.key} scope="col" className={cx('px-5 py-3 font-semibold', c.className)}>{c.label}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {rows.map((r, i) => (
              <tr key={r.id ?? r.reference ?? i} onClick={onRow ? () => onRow(r) : undefined} className={cx('transition-colors duration-150 hover:bg-sand-100/60', onRow && 'cursor-pointer')}>
                {columns.map((c) => <td key={c.key} className={cx('px-5 py-3.5 align-middle', c.className)}>{c.render ? c.render(r) : r[c.key]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-6 inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-sand-100 p-1.5" role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cx('whitespace-nowrap rounded-full px-4 py-2 text-sm transition-all duration-200', value === t.value ? 'bg-white font-medium text-ink shadow-card' : 'text-ink-500 hover:text-ink')}>{t.label}</button>
      ))}
    </div>
  );
}

// Simple bar chart for dashboards: series = [{label, value}]. Bars grow in on load.
export function BarChart({ series, height = 120, color = '#14654f' }) {
  const max = Math.max(1, ...series.map((s) => Number(s.value) || 0));
  return (
    <div className="flex items-end gap-[3px]" style={{ height }} role="img" aria-label="Bar chart">
      {series.map((s, i) => (
        <m.div key={i} title={`${s.label}: ${s.value}`} className="flex-1 rounded-t transition-opacity hover:opacity-80"
          initial={{ height: 2 }} animate={{ height: `${Math.max(2, ((Number(s.value) || 0) / max) * 100)}%` }} transition={{ duration: 0.6, ease, delay: i * 0.012 }}
          style={{ background: color, opacity: s.value ? 1 : 0.25 }} />
      ))}
    </div>
  );
}
