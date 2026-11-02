import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function LoginPage() {
  const { signIn, register, signInWithGoogle } = useAuth();
  const googleButton = useRef(null);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleButton.current) return;
    const render = () => {
      if (!window.google?.accounts?.id || !googleButton.current) return;
      window.google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: async response => {
        setBusy(true); setError('');
        try { await signInWithGoogle(response.credential); }
        catch (err) { setError(err.message); }
        finally { setBusy(false); }
      } });
      window.google.accounts.id.renderButton(googleButton.current, { theme: 'outline', size: 'large', shape: 'rectangular', text: 'continue_with', width: 320 });
    };
    if (window.google?.accounts?.id) { render(); return; }
    let script = document.querySelector('script[data-google-identity]');
    if (!script) {
      script = document.createElement('script'); script.src = 'https://accounts.google.com/gsi/client'; script.async = true; script.defer = true; script.dataset.googleIdentity = 'true'; document.head.appendChild(script);
    }
    script.addEventListener('load', render);
    return () => script.removeEventListener('load', render);
  }, [signInWithGoogle, mode]);

  const submit = async event => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      if (mode === 'register') await register(name, email, password);
      else await signIn(email, password);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return <main className="auth-page"><section className="auth-card"><Link to="/" className="auth-brand"><span className="brand-mark"><Store size={18} /></span>Quick POS</Link><h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1><p className="auth-intro">Sign in to manage your shop. Your records stay available on this device when offline.</p>
    {error && <div role="alert" className="auth-error">{error}</div>}
    <form onSubmit={submit} className="space-y-3">
      {mode === 'register' && <label className="label">Your name<input className="input-field mt-1" autoComplete="name" required minLength="2" value={name} onChange={e => setName(e.target.value)} placeholder="Shop owner name" /></label>}
      <label className="label">Email address<input className="input-field mt-1" autoComplete="email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
      <label className="label">Password<input className="input-field mt-1" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} type="password" required minLength={mode === 'register' ? 10 : 1} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === 'register' ? 'At least 10 characters' : 'Your password'} /></label>
      <button disabled={busy} className="btn-primary w-full">{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
    </form>
    <div className="auth-divider"><span>or continue with</span></div>
    {GOOGLE_CLIENT_ID ? <div className="google-button-wrap"><div ref={googleButton} /></div> : <div className="google-unavailable"><KeyRound size={15} /> Google sign-in needs VITE_GOOGLE_CLIENT_ID</div>}
    <p className="auth-switch">{mode === 'login' ? 'New to Quick POS?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
    <p className="auth-footnote">Use the same account on each device. Local records remain private to your account.</p>
  </section></main>;
}
