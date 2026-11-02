const SESSION_KEY = 'quickpos_auth_session';

export function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); }
  catch { return null; }
}

export function getAccessToken() { return readSession()?.token || ''; }

export function writeSession(session) { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); }

export function clearSession() { localStorage.removeItem(SESSION_KEY); }
