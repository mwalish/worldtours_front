import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Field, Input, Notice, Spinner, ErrorBox } from '../components/ui';
import { api } from '../lib/api';
import { homeFor, useAuth } from '../lib/auth';
import { useAsync } from '../lib/hooks';
import { useEffect } from 'react';

function Shell({ title, subtitle, children, footer }) {
  return (
    <div className="container-page grid min-h-[70vh] place-items-center py-12">
      <div className="card w-full max-w-md p-7">
        <h1 className="text-3xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-500">{subtitle}</p>}
        <div className="mt-6 space-y-4">{children}</div>
        {footer && <p className="mt-6 text-center text-sm text-ink-500">{footer}</p>}
      </div>
    </div>
  );
}

// After signing in: back to the page that asked for it, otherwise to the person's own home
// (Super Admin: admin dashboard, support agent: tickets, partner: provider dashboard, traveler: home).
const useAfterAuth = () => {
  const nav = useNavigate();
  const loc = useLocation();
  const { user } = useAuth();
  return () => nav(loc.state?.from || homeFor(user), { replace: true });
};

export function Login() {
  const { startSession, user } = useAuth();
  const done = useAfterAuth();
  const { busy, error, run } = useAsync();
  const [f, setF] = useState({ email: '', password: '' });
  useEffect(() => { if (user) done(); /* eslint-disable-next-line */ }, [user]);
  const submit = (e) => {
    e.preventDefault();
    run(async () => { startSession(await api.login({ email: f.email.trim(), password: f.password })); });
  };
  return (
    <Shell title="Welcome back" subtitle="Sign in to manage bookings and trips."
      footer={<>New here? <Link className="font-semibold text-clay" to="/register">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox message={error} />
        <Field label="Email"><Input type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password"><Input type="password" required autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <div className="text-right text-sm"><Link className="text-ink-500 hover:underline" to="/forgot-password">Forgot password?</Link></div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : 'Sign in'}</button>
      </form>
    </Shell>
  );
}

export function Register() {
  const { startSession, user, currency } = useAuth();
  const done = useAfterAuth();
  const { busy, error, run } = useAsync();
  const [f, setF] = useState({ username: '', email: '', phone: '', password: '' });
  useEffect(() => { if (user) done(); /* eslint-disable-next-line */ }, [user]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    run(async () => { startSession(await api.register({ ...f, email: f.email.trim(), preferred_currency: currency })); });
  };
  return (
    <Shell title="Create your account" subtitle="One account for stays, rides, activities and local services."
      footer={<>Already registered? <Link className="font-semibold text-clay" to="/login">Sign in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox message={error} />
        <Field label="Full name"><Input required autoComplete="name" value={f.username} onChange={set('username')} /></Field>
        <Field label="Email"><Input type="email" required autoComplete="email" value={f.email} onChange={set('email')} /></Field>
        <Field label="Phone" hint="Used for M-Pesa and booking updates."><Input type="tel" autoComplete="tel" placeholder="07XX XXX XXX" value={f.phone} onChange={set('phone')} /></Field>
        <Field label="Password" hint="At least 8 characters, not too common."><Input type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : 'Create account'}</button>
      </form>
    </Shell>
  );
}

export function Forgot() {
  const { busy, error, run } = useAsync();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  return (
    <Shell title="Reset your password" subtitle="We'll email you a reset link." footer={<Link className="font-semibold text-clay" to="/login">Back to sign in</Link>}>
      {sent ? <Notice tone="ok">If that email has an account, a reset link is on its way.</Notice> : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.forgotPassword(email.trim()); setSent(true); }); }}>
          <ErrorBox message={error} />
          <Field label="Email"><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <button className="btn-primary w-full" disabled={busy}>Send reset link</button>
        </form>
      )}
    </Shell>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const { busy, error, run } = useAsync();
  const [pw, setPw] = useState('');
  const [ok, setOk] = useState(false);
  const token = params.get('token') ?? '';
  return (
    <Shell title="Choose a new password" footer={<Link className="font-semibold text-clay" to="/login">Go to sign in</Link>}>
      {ok ? <Notice tone="ok">Password updated. You can sign in now.</Notice> : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.resetPassword({ token, new_password: pw }); setOk(true); }); }}>
          {!token && <Notice tone="warn">This link is missing its token. Open the link from your email again.</Notice>}
          <ErrorBox message={error} />
          <Field label="New password"><Input type="password" required minLength={8} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <button className="btn-primary w-full" disabled={busy || !token}>Update password</button>
        </form>
      )}
    </Shell>
  );
}

export function VerifyEmail() {
  const [params] = useSearchParams();
  const { refreshUser, user } = useAuth();
  const [state, setState] = useState({ loading: true, msg: '', ok: false });
  useEffect(() => {
    const token = params.get('token');
    if (!token) { setState({ loading: false, msg: 'This link is missing its token.', ok: false }); return; }
    api.verifyEmail({ token }).then((d) => { setState({ loading: false, msg: d.message, ok: true }); if (user) refreshUser().catch(() => {}); })
      .catch((e) => setState({ loading: false, msg: e.message, ok: false }));
    // eslint-disable-next-line
  }, []);
  return (
    <Shell title="Email verification">
      {state.loading ? <Spinner /> : <Notice tone={state.ok ? 'ok' : 'warn'}>{state.msg}</Notice>}
      <Link to="/" className="btn-dark w-full">Continue</Link>
    </Shell>
  );
}
