import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import storage from '../services/storage.js';
import { clearSession, readSession, writeSession } from '../services/authSession.js';

const AuthContext = createContext(null);
const savedSession = readSession();
if (savedSession?.user?.id) storage.setStorageScope(savedSession.user.id);

async function requestSession(path, body) {
  const response = await fetch(`/api/auth/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Authentication failed.');
  return result;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(savedSession);
  const [checking, setChecking] = useState(Boolean(savedSession?.token));

  const acceptSession = useCallback(value => {
    if (!value?.token || !value?.user?.id) throw new Error('The server returned an invalid session.');
    storage.setStorageScope(value.user.id, true);
    writeSession(value);
    setSession(value);
    return value;
  }, []);

  const signIn = useCallback(async (email, password) => acceptSession(await requestSession('login', { email, password })), [acceptSession]);
  const register = useCallback(async (name, email, password) => acceptSession(await requestSession('register', { name, email, password })), [acceptSession]);
  const signInWithGoogle = useCallback(async credential => acceptSession(await requestSession('google', { credential })), [acceptSession]);
  const signOut = useCallback(() => { clearSession(); storage.setStorageScope('default'); setSession(null); }, []);

  useEffect(() => {
    if (!session?.token) { setChecking(false); return; }
    let active = true;
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${session.token}` } })
      .then(async response => {
        if (response.status === 401) { if (active) signOut(); return; }
        if (response.ok) {
          const result = await response.json();
          if (active && result.user?.id === session.user.id) {
            const next = { ...session, user: result.user };
            writeSession(next); setSession(next);
          }
        }
      })
      .catch(() => {}) // Cached identity keeps local records usable offline; sync still requires a valid token.
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []); // Validate the initial session once when the app starts.

  const value = useMemo(() => ({ user: session?.user || null, token: session?.token || null, checking, signIn, register, signInWithGoogle, signOut }), [session, checking, signIn, register, signInWithGoogle, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
