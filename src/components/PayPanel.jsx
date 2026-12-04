import React, { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { money } from '../lib/format';
import { useAsync, usePoll } from '../lib/hooks';
import { ErrorBox, Field, Input, Notice, Spinner, cx } from './ui';

function loadStripe() {
  if (window.Stripe) return Promise.resolve(window.Stripe);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://js.stripe.com/v3/';
    s.onload = () => resolve(window.Stripe);
    s.onerror = () => reject(new Error('Could not load the card form. Check your connection.'));
    document.head.appendChild(s);
  });
}

function StripeForm({ booking, config, onPaid }) {
  const mount = useRef(null);
  const stripeRef = useRef(null);
  const cardRef = useRef(null);
  const [ready, setReady] = useState(false);
  const { busy, error, run, setError } = useAsync();
  useEffect(() => {
    let card;
    loadStripe().then((Stripe) => {
      stripeRef.current = Stripe(config.stripe_publishable_key);
      card = stripeRef.current.elements().create('card', { style: { base: { fontSize: '16px', color: '#0f2e2c' } } });
      card.mount(mount.current);
      cardRef.current = card;
      setReady(true);
    }).catch((e) => setError(e.message));
    return () => card?.destroy();
    // eslint-disable-next-line
  }, []);
  const pay = () => run(async () => {
    const { payment, client_secret: secret } = await api.pay({ booking: booking.reference, provider: 'stripe' });
    const { error: err } = await stripeRef.current.confirmCardPayment(secret, { payment_method: { card: cardRef.current } });
    if (err) throw new Error(err.message);
    onPaid(payment);
  });
  return (
    <div className="space-y-3">
      <ErrorBox message={error} />
      <div ref={mount} className="input" />
      <button className="btn-primary w-full" disabled={!ready || busy} onClick={pay}>{busy ? <Spinner className="h-4 w-4" /> : `Pay ${money(booking.amount_due, booking.currency)}`}</button>
    </div>
  );
}

function MpesaForm({ booking, onPaid }) {
  const { user } = useAuth();
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [payment, setPayment] = useState(null);
  const [failed, setFailed] = useState('');
  const { busy, error, run } = useAsync();
  const start = () => run(async () => {
    setFailed('');
    const d = await api.pay({ booking: booking.reference, provider: 'mpesa', phone: phone.trim() });
    setPayment(d.payment);
  });
  usePoll(async () => {
    try {
      const p = await api.payment(payment.id);
      if (p.status === 'succeeded') { onPaid(p); return true; }
      if (p.status === 'failed' || p.status === 'cancelled') { setFailed(p.failure_reason || 'The payment was not completed.'); setPayment(null); return true; }
    } catch { /* keep polling */ }
    return false;
  }, 3000, !!payment);
  if (payment) return <Notice tone="warn"><span className="inline-flex items-center gap-2"><Spinner className="h-4 w-4" /> Check your phone and enter your M-Pesa PIN. This page updates automatically.</span></Notice>;
  return (
    <div className="space-y-3">
      <ErrorBox message={error || failed} />
      <Field label="M-Pesa number" hint="Format 07XX XXX XXX or 2547XXXXXXXX"><Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
      <button className="btn-primary w-full" disabled={busy || phone.trim().length < 9} onClick={start}>{busy ? <Spinner className="h-4 w-4" /> : `Pay ${money(booking.amount_due, booking.currency)} with M-Pesa`}</button>
    </div>
  );
}

export default function PayPanel({ booking, onPaid }) {
  const [config, setConfig] = useState(null);
  const [method, setMethod] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    api.paymentConfig().then((c) => { setConfig(c); setMethod(c.providers?.[0] ?? ''); }).catch((e) => setError(e.message));
  }, []);
  if (error) return <ErrorBox message={error} />;
  if (!config) return <Spinner />;
  if (!config.providers?.length) return <Notice tone="warn">Online payment isn't switched on yet. Contact the host to arrange payment.</Notice>;
  const labels = { mpesa: 'M-Pesa', stripe: 'Card' };
  return (
    <div className="space-y-4">
      {config.providers.length > 1 && (
        <div className="grid grid-cols-2 gap-2" role="tablist">{config.providers.map((p) => (
          <button key={p} role="tab" aria-selected={method === p} onClick={() => setMethod(p)} className={cx('rounded-xl border px-3 py-2 text-sm font-semibold', method === p ? 'border-clay bg-clay-100' : 'border-sand-300 bg-white')}>{labels[p] ?? p}</button>))}</div>
      )}
      {method === 'mpesa' && <MpesaForm booking={booking} onPaid={onPaid} />}
      {method === 'stripe' && <StripeForm key="stripe" booking={booking} config={config} onPaid={onPaid} />}
    </div>
  );
}
