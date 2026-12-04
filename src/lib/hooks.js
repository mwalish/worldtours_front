import { useCallback, useEffect, useRef, useState } from 'react';
import { isCancel } from './api';

// Run an async loader whenever `deps` change. Aborts stale requests, exposes {data, error, loading, reload, setData}.
export function useLoad(loader, deps = [], { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: '', loading: enabled });
  const [tick, setTick] = useState(0);
  const ref = useRef(loader);
  ref.current = loader;
  useEffect(() => {
    if (!enabled) { setState((s) => ({ ...s, loading: false })); return undefined; }
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: '' }));
    ref.current(ctrl.signal)
      .then((data) => setState({ data, error: '', loading: false }))
      .catch((e) => { if (!isCancel(e)) setState((s) => ({ ...s, error: e.message, loading: false })); });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, enabled]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const setData = useCallback((fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })), []);
  return { ...state, reload, setData };
}

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

// Poll `fn` every `ms` while `active`. Stops when fn returns true.
export function usePoll(fn, ms, active) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return undefined;
    let stop = false;
    const id = setInterval(async () => { if (!stop && (await ref.current())) clearInterval(id); }, ms);
    return () => { stop = true; clearInterval(id); };
  }, [ms, active]);
}

export function useAsync() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = useCallback(async (fn) => {
    setBusy(true); setError('');
    try { return await fn(); } catch (e) { setError(e.message); return undefined; } finally { setBusy(false); }
  }, []);
  return { busy, error, setError, run };
}
